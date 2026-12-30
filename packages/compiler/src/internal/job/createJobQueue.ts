import type { IAutoMovieCompilerFinding } from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type {
  IAutoMovieCompilerJobRequest,
  IAutoMovieCompilerStorage,
} from "../../session";
import { finding } from "../diagnostics";
import type { IDatabase } from "../records/IDatabase";
import type { IJobOffer } from "./IJobOffer";
import type { IPendingJob } from "./IPendingJob";
import { jobAddress } from "./jobAddress";

/** Join equal jobs of a session, bound aggregate admission, and put a forced one behind the work before it. */
export function createJobQueue(
  database: IDatabase,
  limits?: AutoMovieCompiler.IJobLimits,
): (
  entry: string,
  request: IAutoMovieCompilerJobRequest,
) => ReturnType<AutoMovieCompiler["runJob"]> {
  const maxSlots: number = limits?.concurrency ?? Infinity;
  const maxBytes: number = limits?.maximumBytes ?? Infinity;
  const queues: Map<IAutoMovieCompilerStorage, Map<string, IPendingJob>> = new Map();
  let activeSlots: number = 0;
  let activeBytes: number = 0;
  let verifyingBytes: number = 0;
  let head: IGateWaiter | undefined;
  let tail: IGateWaiter | undefined;

  // Each cancellation already knows its waiter. Unlink it without walking
  // or moving any of the other requests, including when the head changes.
  function unlink(waiter: IGateWaiter): void {
    if (waiter.previous) waiter.previous.next = waiter.next;
    else head = waiter.next;
    if (waiter.next) waiter.next.previous = waiter.previous;
    else tail = waiter.previous;
    waiter.previous = undefined;
    waiter.next = undefined;
    waiter.detach();
  }

  function canAdmit(reserveBytes: number): boolean {
    return activeSlots < maxSlots && reserveBytes <= maxBytes - activeBytes;
  }

  // A disconnected verifier still owns its private copy. Its settlement,
  // independent of the audience or the gate, returns these bytes.
  async function verifyCopy(
    request: IAutoMovieCompilerJobRequest,
    bytes: Uint8Array,
  ): Promise<string | null> {
    const size = bytes.length;
    verifyingBytes += size;
    try {
      return await request.verify(new Uint8Array(bytes));
    } finally {
      verifyingBytes -= size;
    }
  }

  function drainWaiters(): void {
    while (head && canAdmit(head.reserveBytes)) {
      const next: IGateWaiter = head;
      unlink(next);
      ++activeSlots;
      activeBytes += next.reserveBytes;
      next.resolve(true);
    }
  }

  function acquireGate(
    reserveBytes: number,
    cohortSignal: AbortSignal,
  ): Promise<boolean> {
    if (cohortSignal.aborted) return Promise.resolve(false);
    if (!head && canAdmit(reserveBytes)) {
      ++activeSlots;
      activeBytes += reserveBytes;
      return Promise.resolve(true);
    }
    return new Promise<boolean>((resolve) => {
      const onAbort = (): void => {
        unlink(waiter);
        drainWaiters();
        resolve(false);
      };
      const detach = (): void => {
        cohortSignal.removeEventListener("abort", onAbort);
      };
      const waiter: IGateWaiter = {
        previous: tail,
        next: undefined,
        reserveBytes,
        resolve,
        detach,
      };
      if (tail) tail.next = waiter;
      else head = waiter;
      tail = waiter;
      cohortSignal.addEventListener("abort", onAbort, { once: true });
    });
  }

  function releaseGate(reserveBytes: number): void {
    --activeSlots;
    activeBytes -= reserveBytes;
    drainWaiters();
  }

  return async function enqueue(
    entry: string,
    request: IAutoMovieCompilerJobRequest,
  ): ReturnType<AutoMovieCompiler["runJob"]> {
    const {
      name,
      identity,
      storage,
      maximumBytes,
      replace,
      signal: callerSignal,
    }: IAutoMovieCompilerJobRequest = request;
    const sessionSignal: AbortSignal = database.signal;
    const warnings: IAutoMovieCompilerFinding<IAutoMovieCompilerJobRequest.FindingKind>[] = [];
    function warnStorage(reason: string): void {
      warnings.push({
        ...finding(
          "storage",
          [name],
          [],
          identity,
          `A verified stored result of ${name} for this identity`,
          reason,
          "Inspect or replace the stored entry if refusals repeat.",
        ),
        severity: "warning",
      });
    }
    function beside(): {
      readonly warnings?: readonly IAutoMovieCompilerFinding<IAutoMovieCompilerJobRequest.FindingKind>[];
    } {
      return warnings.length > 0 ? { warnings: [...warnings] } : {};
    }
    function failure(
      kind: IAutoMovieCompilerJobRequest.FindingKind,
      reason: string,
    ): Awaited<ReturnType<AutoMovieCompiler["runJob"]>> {
      return {
        success: false,
        value: null,
        errors: [
          finding(
            kind,
            [name],
            [],
            identity,
            `A verified result of ${name} for this identity`,
            reason,
            kind === "stale"
              ? "Ask again in an open session."
              : "Correct the request or its job before asking again.",
          ),
        ],
        ...beside(),
      };
    }
    function sessionClosed(): boolean {
      return sessionSignal.aborted || !database.snapshot(entry);
    }

    if (sessionClosed()) return failure("stale", "The session is closed.");
    if (callerSignal?.aborted) return failure("stale", "The request was aborted.");
    if (!Number.isSafeInteger(maximumBytes) || maximumBytes < 0)
      return failure("result", "The byte limit must be a nonnegative integer.");
    if (limits?.concurrency !== undefined && (!Number.isSafeInteger(limits.concurrency) || limits.concurrency < 1))
      return failure("result", "The job concurrency limit must be a positive integer.");
    if (limits?.maximumBytes !== undefined && (!Number.isSafeInteger(limits.maximumBytes) || limits.maximumBytes < 0))
      return failure("result", "The aggregate job byte limit must be a nonnegative integer.");
    if (maximumBytes > maxBytes)
      return failure(
        "result",
        `The requested ${maximumBytes}-byte limit exceeds the session's ${maxBytes}-byte job budget.`,
      );

    const address: string = jobAddress(name, identity, request.sdkIdentity);
    let queue: Map<string, IPendingJob> | undefined = queues.get(storage);
    if (!queue) queues.set(storage, (queue = new Map()));
    const prior: IPendingJob | undefined = queue.get(address);
    const share: IPendingJob | undefined =
      prior &&
      !prior.cohort.controller.signal.aborted &&
      (!replace || prior.replace) &&
      prior.limit === maximumBytes
        ? prior
        : undefined;

    const cohort: IPendingJob["cohort"] = share
      ? share.cohort
      : {
          controller: new AbortController(),
          verdicts: new Map(),
          activeCallers: 0,
          inFlightMembers: 0,
          gateAcquired: false,
          reserveBytes: maximumBytes,
        };

    if (!share) {
      const onSessionAbort = (): void => {
        if (!cohort.controller.signal.aborted) cohort.controller.abort();
        for (const { demand } of cohort.verdicts.values())
          demand.disconnect?.();
      };
      if (sessionSignal.aborted) cohort.controller.abort();
      else {
        sessionSignal.addEventListener("abort", onSessionAbort, { once: true });
        cohort.detachSessionAbort = () =>
          sessionSignal.removeEventListener("abort", onSessionAbort);
      }
    }

    function cohortStale(): boolean {
      return sessionClosed() || cohort.controller.signal.aborted;
    }

    // Storage and production are shared across verifiers. Each decision has its own audience.
    const existing = cohort.verdicts.get(request.verify);
    const demand: IPendingJob.IDemand = existing?.demand ?? { callers: 0 };
    ++demand.callers;
    ++cohort.activeCallers;
    let callerDetached: boolean = false;
    function detachCaller(): void {
      if (callerDetached) return;
      callerDetached = true;
      if (--demand.callers === 0 && callerSignal?.aborted) {
        cohort.verdicts.delete(request.verify);
        demand.disconnect?.();
      }
      --cohort.activeCallers;
      if (cohort.activeCallers === 0 && !cohort.controller.signal.aborted) {
        cohort.controller.abort();
      }
    }

    async function awaitForCaller(
      sharedWork: ReturnType<AutoMovieCompiler["runJob"]>,
    ): ReturnType<AutoMovieCompiler["runJob"]> {
      if (!callerSignal) {
        try {
          return handOut(await sharedWork);
        } finally {
          detachCaller();
        }
      }
      if (callerSignal.aborted) {
        detachCaller();
        // Prevent unhandled rejection if sharedWork later rejects without other callers.
        void sharedWork.catch(() => undefined);
        return failure("stale", "The request was aborted.");
      }
      return new Promise((resolve, reject) => {
        let settled: boolean = false;
        const onAbort = (): void => {
          if (settled) return;
          settled = true;
          detachCaller();
          void sharedWork.catch(() => undefined);
          resolve(failure("stale", "The request was aborted."));
        };
        callerSignal.addEventListener("abort", onAbort, { once: true });
        void (async (): Promise<void> => {
          try {
            const result = await sharedWork;
            if (settled) return;
            settled = true;
            callerSignal.removeEventListener("abort", onAbort);
            detachCaller();
            resolve(handOut(result));
          } catch (error: unknown) {
            if (settled) return;
            settled = true;
            callerSignal.removeEventListener("abort", onAbort);
            detachCaller();
            reject(error);
          }
        })();
      });
    }

    if (existing) return awaitForCaller(existing.work);

    let offered: IJobOffer | undefined;
    async function produce(): ReturnType<AutoMovieCompiler["runJob"]> {
      if (cohortStale()) return failure("stale", "The session closed.");
      const admitted: boolean = await acquireGate(
        cohort.reserveBytes,
        cohort.controller.signal,
      );
      if (!admitted || cohortStale()) {
        if (admitted) releaseGate(cohort.reserveBytes);
        return failure("stale", "The session closed or the request was aborted.");
      }
      cohort.gateAcquired = true;
      let stored: IAutoMovieCompilerStorage.IReadResult | null;
      try {
        stored = storage.readBounded
          ? await storage.readBounded(address, {
              maximumBytes,
              payload: !replace,
              signal: cohort.controller.signal,
            })
          : await storage.read(address);
      } catch (error) {
        return failure(cohortStale() ? "stale" : "storage", String(error));
      }
      if (cohortStale())
        return failure("stale", "The session closed during the read of the store.");
      if (!replace && stored) {
        if (stored.bytes === null) {
          if (stored.size > maximumBytes) {
            warnStorage(
              `The stored result at ${address} holds ${stored.size} bytes, exceeding the ${maximumBytes}-byte limit; rebuilding.`,
            );
          } else {
            warnStorage(
              `The stored result at ${address} reports ${stored.size} bytes, but no payload bytes were read; rebuilding.`,
            );
          }
        } else if (stored.size !== stored.bytes.length) {
          warnStorage(
            `The stored result at ${address} reports ${stored.size} bytes, but ${stored.bytes.length} bytes were read; rebuilding.`,
          );
        } else if (stored.size > maximumBytes) {
          warnStorage(
            `The stored result at ${address} holds ${stored.size} bytes, exceeding the ${maximumBytes}-byte limit; rebuilding.`,
          );
        } else {
          return decide({
            product: { identity, bytes: stored.bytes },
            source: "stored",
            generation: stored.generation,
            warnings: structuredClone(warnings),
          }, "stored");
        }
      }
      return build(stored?.generation ?? null);
    }
    async function build(
      expected: string | null,
    ): ReturnType<AutoMovieCompiler["runJob"]> {
      let result: IAutoMovieCompilerJobRequest.IResult | IAutoMovieCompilerJobRequest.IFailure;
      try {
        result = await request.run(cohort.controller.signal);
      } catch (error) {
        return failure(cohortStale() ? "stale" : "run", String(error));
      }
      if (cohortStale())
        return failure("stale", "The session closed while the job ran.");
      if ("stage" in result)
        return failure("run", `${result.stage}: ${result.message}`);
      if (result.identity !== identity)
        return failure("result", `The job reported the identity ${result.identity}.`);
      if (result.bytes.length > maximumBytes)
        return failure("result", `The result holds ${result.bytes.length} bytes, and at most ${maximumBytes} are accepted.`);
      return decide(
        {
          product: { identity, bytes: result.bytes },
          source: "fresh",
          generation: expected,
          warnings: structuredClone(warnings),
        },
        "job",
      );
    }
    async function decide(
      candidate: IJobOffer,
      origin: "stored" | "job" | "shared",
    ): ReturnType<AutoMovieCompiler["runJob"]> {
      // A verifier can write, refuse or throw, and another caller is still offered the same bytes.
      offered = candidate;
      const { product }: IJobOffer = candidate;
      if (!demand.callers) return failure("stale", "The request was aborted.");
      if (product.bytes.length > maxBytes - verifyingBytes)
        return failure("result", `The ${product.bytes.length}-byte verification copy exceeds the remaining ${maxBytes - verifyingBytes}-byte verification budget.`);
      const verdict = verifyCopy(request, product.bytes);
      let refused: string | null;
      try {
        refused = await new Promise<string | null>((resolve, reject) => {
          demand.disconnect = () => resolve(null);
          void verdict.then(resolve).catch(reject);
          if (!demand.callers || cohortStale()) demand.disconnect();
        });
      } finally {
        delete demand.disconnect;
      }
      if (!demand.callers) return failure("stale", "The request was aborted.");
      if (cohortStale()) {
        offered = undefined;
        return failure(
          "stale",
          `The session closed while verifying the ${origin} result.`,
        );
      }
      if (refused !== null) {
        if (candidate.source !== "stored") return failure("result", refused);
        warnStorage(
          `The stored result at ${address} was refused by verification: ${refused}`,
        );
        offered = undefined;
        return build(candidate.generation);
      }
      if (candidate.source !== "fresh")
        return { success: true, value: product, ...beside() };
      // A failed conditional write ends this offer for every waiting caller.
      offered = undefined;
      try {
        const accepted: boolean = await storage.store({
          address,
          bytes: product.bytes,
          expected: candidate.generation,
        });
        if (!accepted || cohortStale())
          return failure("stale", "The session closed or another process stored a result.");
      } catch (error) {
        return failure(cohortStale() ? "stale" : "storage", String(error));
      }
      offered = { ...candidate, source: "published", warnings: structuredClone(warnings) };
      return { success: true, value: product, ...beside() };
    }
    async function join(
      previous: IPendingJob,
    ): ReturnType<AutoMovieCompiler["runJob"]> {
      try {
        await previous.work;
      } catch (error) {
        if (!previous.offered) throw error;
      }
      const candidate: IJobOffer | undefined = previous.offered;
      if (!candidate) return previous.work;
      if (cohortStale())
        return failure("stale", "The session closed before verifying the shared result.");
      if (candidate.warnings.length > 0)
        warnings.push(...structuredClone(candidate.warnings));
      return decide(candidate, "shared");
    }

    ++cohort.inFlightMembers;
    const rawWork: ReturnType<AutoMovieCompiler["runJob"]> = share
      ? join(share)
      : (prior?.work.catch(() => undefined) ?? Promise.resolve()).then(produce);
    const work: ReturnType<AutoMovieCompiler["runJob"]> = rawWork.finally(() => {
      --cohort.inFlightMembers;
      if (cohort.inFlightMembers === 0) {
        cohort.detachSessionAbort?.();
        cohort.detachSessionAbort = undefined;
        if (cohort.gateAcquired) {
          cohort.gateAcquired = false;
          releaseGate(cohort.reserveBytes);
        }
        if (queue!.get(address)?.cohort === cohort) queue!.delete(address);
        if (queue!.size === 0) queues.delete(storage);
      }
    });
    cohort.verdicts.set(request.verify, { work, demand });
    queue.set(address, {
      work,
      limit: maximumBytes,
      replace: share?.replace ?? !!replace,
      verify: request.verify,
      cohort,
      get offered(): IJobOffer | undefined {
        return offered;
      },
    });
    return awaitForCaller(work);
  };
}

interface IGateWaiter {
  previous: IGateWaiter | undefined;
  next: IGateWaiter | undefined;
  readonly reserveBytes: number;
  readonly resolve: (admitted: boolean) => void;
  readonly detach: () => void;
}

/** Give one caller a result of its own. The bytes can be a view into a larger buffer, of which only they are copied. */
function handOut(
  result: Awaited<ReturnType<AutoMovieCompiler["runJob"]>>,
): Awaited<ReturnType<AutoMovieCompiler["runJob"]>> {
  if (!result.success) return structuredClone(result);
  const { value, warnings } = result;
  return {
    ...result,
    value: { ...value, bytes: new Uint8Array(value.bytes) },
    ...(warnings ? { warnings: structuredClone(warnings) } : {}),
  };
}

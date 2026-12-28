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
  const waiters: IGateWaiter[] = [];

  function canAdmit(reserveBytes: number): boolean {
    return activeSlots < maxSlots && activeBytes + reserveBytes <= maxBytes;
  }

  function drainWaiters(): void {
    while (waiters.length > 0 && canAdmit(waiters[0]!.reserveBytes)) {
      const next: IGateWaiter = waiters.shift()!;
      next.detach();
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
    if (waiters.length === 0 && canAdmit(reserveBytes)) {
      ++activeSlots;
      activeBytes += reserveBytes;
      return Promise.resolve(true);
    }
    return new Promise<boolean>((resolve) => {
      const onAbort = (): void => {
        const idx: number = waiters.indexOf(waiter);
        if (idx !== -1) waiters.splice(idx, 1);
        detach();
        drainWaiters();
        resolve(false);
      };
      const detach = (): void => {
        cohortSignal.removeEventListener("abort", onAbort);
      };
      const waiter: IGateWaiter = {
        reserveBytes,
        resolve,
        detach,
      };
      waiters.push(waiter);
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

    // Track this caller's liveness independently so disconnecting one peer preserves shared work.
    ++cohort.activeCallers;
    let callerDetached: boolean = false;
    function detachCaller(): void {
      if (callerDetached) return;
      callerDetached = true;
      --cohort.activeCallers;
      if (cohort.activeCallers === 0 && !cohort.controller.signal.aborted) {
        cohort.controller.abort();
      }
    }

    function awaitForCaller(
      sharedWork: ReturnType<AutoMovieCompiler["runJob"]>,
    ): ReturnType<AutoMovieCompiler["runJob"]> {
      if (!callerSignal) {
        return sharedWork.then(
          (result) => {
            detachCaller();
            return handOut(result);
          },
          (error) => {
            detachCaller();
            throw error;
          },
        );
      }
      if (callerSignal.aborted) {
        detachCaller();
        // Prevent unhandled rejection if sharedWork later rejects without other callers.
        void sharedWork.catch(() => undefined);
        return Promise.resolve(failure("stale", "The request was aborted."));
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
        sharedWork.then(
          (result) => {
            if (settled) return;
            settled = true;
            callerSignal.removeEventListener("abort", onAbort);
            detachCaller();
            resolve(handOut(result));
          },
          (error) => {
            if (settled) return;
            settled = true;
            callerSignal.removeEventListener("abort", onAbort);
            detachCaller();
            reject(error);
          },
        );
      });
    }

    // Equivalent verifier (same function identity) already active in this cohort -> share its verdict directly.
    if (share) {
      const existing: ReturnType<AutoMovieCompiler["runJob"]> | undefined =
        cohort.verdicts.get(request.verify);
      if (existing) return awaitForCaller(existing);
    }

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
      const refused: string | null = await request.verify(
        new Uint8Array(product.bytes),
      );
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
          // A store may keep them, because every verifier and caller gets a copy.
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
    cohort.verdicts.set(request.verify, work);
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

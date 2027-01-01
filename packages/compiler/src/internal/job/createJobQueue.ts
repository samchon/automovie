import type { IAutoMovieCompilerFinding } from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type {
  IAutoMovieCompilerJobRequest,
  IAutoMovieCompilerStorage,
} from "../../session";
import { finding } from "../diagnostics";
import type { IDatabase } from "../records/IDatabase";
import type { IForest } from "../records/inputs/IForest";
import { bufferByteLength } from "../records/inputs/bufferByteLength";
import { payloadView } from "../records/inputs/payloadView";
import { requestTrial } from "../records/requestTrial";
import { sampleSession } from "../records/sampleSession";
import type { IJobOffer } from "./IJobOffer";
import type { IPendingJob } from "./IPendingJob";
import { TrialExhausted } from "./TrialExhausted";
import { jobAddress } from "./jobAddress";

/** Join equal jobs of a session, bound aggregate admission, and put a forced one behind the work before it. */
export function createJobQueue(
  database: IDatabase,
  limits?: AutoMovieCompiler.IJobLimits,
): (
  entry: string,
  request: IAutoMovieCompilerJobRequest,
  viewSignal?: AbortSignal,
) => ReturnType<AutoMovieCompiler["runJob"]> {
  const { concurrency, maximumBytes: budget } = limits ?? {};
  const maxSlots: number = concurrency ?? Infinity;
  const maxBytes: number = budget ?? Infinity;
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
    verify: IAutoMovieCompilerJobRequest["verify"],
    bytes: Uint8Array,
    current: () => boolean,
    trial: IAutoMovieCompilerJobRequest.ITrial | undefined,
  ): Promise<string | null> {
    const size = bytes.length;
    trial?.dispatch("verifications");
    trial?.debit("traversed", size);
    trial?.checkpoint?.("verification", size);
    const release = trial?.reserve(size);
    verifyingBytes += size;
    try {
      if (!current()) return null;
      return await verify.call(request, new Uint8Array(bytes));
    } finally {
      verifyingBytes -= size;
      release?.();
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
    viewSignal?: AbortSignal,
  ): ReturnType<AutoMovieCompiler["runJob"]> {
    const {
      name,
      identity,
      trial = requestTrial(database.store),
    }: IAutoMovieCompilerJobRequest = request;
    trial?.debit("occurrences");
    if (trial) sampleSession(trial, database.store, database.memory);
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
    // Observe the request for the current generation, including a failed
    // lookup. A host's private identity calculation is outside the queue.
    function generationOf(name: string): IForest | undefined {
      if (trial && !trial.debit("dependencies")) trial.checkpoint?.("reading a stored job");
      return database.snapshot(name);
    }
    function sessionClosed(): boolean {
      return sessionSignal.aborted || (!!database.store.codeVersion && !generationOf(entry));
    }

    let source: IForest | undefined;
    try {
      source = generationOf(entry);
    } catch (error) {
      if (error instanceof TrialExhausted) return failure("result", error.message);
      throw error;
    }
    if (!source || sessionSignal.aborted) return failure("stale", "The session is closed.");
    const { sdkIdentity, storage, maximumBytes, replace, run, verify, signal } = request;
    if (signal?.aborted || viewSignal?.aborted) return failure("stale", "The request was aborted.");
    if (!Number.isSafeInteger(maximumBytes) || maximumBytes < 0)
      return failure("result", "The byte limit must be a nonnegative integer.");
    if (concurrency !== undefined && (!Number.isSafeInteger(concurrency) || concurrency < 1))
      return failure("result", "The job concurrency limit must be a positive integer.");
    if (budget !== undefined && (!Number.isSafeInteger(budget) || budget < 0))
      return failure("result", "The aggregate job byte limit must be a nonnegative integer.");
    if (maximumBytes > maxBytes)
      return failure(
        "result",
        `The requested ${maximumBytes}-byte limit exceeds the session's ${maxBytes}-byte job budget.`,
      );

    const generation: AbortSignal = (source.jobs ??= new AbortController()).signal;
    const callerSignal: AbortSignal = signal || viewSignal
      ? AbortSignal.any([generation, ...(signal ? [signal] : []), ...(viewSignal ? [viewSignal] : [])])
      : generation;
    const address: string = jobAddress(name, identity, sdkIdentity);
    let queue: Map<string, IPendingJob> | undefined = queues.get(storage);
    if (!queue) queues.set(storage, (queue = new Map()));
    try {
      if (trial && !trial.debit("dependencies")) trial.checkpoint?.("looking up a queued job");
    } catch (error) {
      if (error instanceof TrialExhausted) return failure("result", error.message);
      throw error;
    }
    const prior: IPendingJob | undefined = queue.get(address);
    const share: IPendingJob | undefined =
      prior &&
      prior.budget === (trial?.checkpoint ? trial : undefined) &&
      !prior.cohort.controller.signal.aborted &&
      (!replace || prior.replace) &&
      prior.limit === maximumBytes
        ? prior
        : undefined;

    if (share) trial?.dispatch("joins");
    const cohort: IPendingJob["cohort"] = share
      ? share.cohort
      : {
          controller: new AbortController(),
          entries: new Map(),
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
      if (sessionSignal.aborted || cohort.controller.signal.aborted) return true;
      // Without a host identity callback, edits and closure synchronously
      // abort the relevant caller signals. No entry scan can reveal more.
      if (!database.store.codeVersion) return false;
      // A host identity read can disconnect an entry. Another entry may
      // still require these same bytes after the producer's caller left.
      for (const name of cohort.entries.keys())
        if (!generationOf(name)) return true;
      return cohort.controller.signal.aborted;
    }

    // Storage and production are shared across verifiers. Each decision has its own audience.
    const existing = cohort.verdicts.get(verify);
    const demand: IPendingJob.IDemand = existing?.demand ?? { callers: 0 };
    ++demand.callers;
    ++cohort.activeCallers;
    cohort.entries.set(entry, (cohort.entries.get(entry) ?? 0) + 1);
    let callerDetached: boolean = false;
    function releaseIdle(): void {
      if (cohort.inFlightMembers || cohort.activeCallers || !cohort.releaseCandidates) return;
      const drops = cohort.releaseCandidates;
      delete cohort.releaseCandidates;
      let failure: { error: unknown } | undefined;
      for (const release of drops) {
        try { release(); } catch (error) { failure ??= { error }; }
      }
      if (failure) throw failure.error;
    }
    function detachCaller(): void {
      if (callerDetached) return;
      callerDetached = true;
      const count: number = cohort.entries.get(entry)!;
      if (count === 1) cohort.entries.delete(entry);
      else cohort.entries.set(entry, count - 1);
      if (--demand.callers === 0 && callerSignal.aborted) {
        cohort.verdicts.delete(verify);
        demand.disconnect?.();
      }
      --cohort.activeCallers;
      try {
        releaseIdle();
      } finally {
        if (cohort.activeCallers === 0 && !cohort.controller.signal.aborted)
          cohort.controller.abort();
      }
    }

    async function awaitForCaller(
      sharedWork: ReturnType<AutoMovieCompiler["runJob"]>,
    ): ReturnType<AutoMovieCompiler["runJob"]> {
      if (callerSignal.aborted || sessionSignal.aborted) {
        // Observe shared rejections even if detaching this caller throws.
        void sharedWork.catch(() => undefined);
        detachCaller();
        return failure("stale", "The request was aborted.");
      }
      return new Promise((resolve, reject) => {
        let settled: boolean = false;
        // Claim this caller before detaching. Removing a listener or releasing
        // the last caller can synchronously abort the cohort again.
        function settle(outcome:
          | { answer: Awaited<typeof sharedWork>; refused?: true }
          | { error: unknown },
        ): void {
          if (settled) return;
          settled = true;
          let cleanup: { error: unknown } | undefined;
          for (const signal of [callerSignal, cohort.controller.signal]) {
            try { signal.removeEventListener("abort", onAbort); }
            catch (error) { cleanup ??= { error }; }
          }
          try {
            detachCaller();
          } catch (error) {
            cleanup ??= { error };
          }
          // Preserve a failed operation, including a mapped budget refusal.
          // Otherwise the first cleanup failure supersedes delivery or abort.
          if ("error" in outcome) reject(outcome.error);
          else if (cleanup && !outcome.refused) reject(cleanup.error);
          else resolve(outcome.answer);
        }
        function onAbort(): void {
          if (settled) return;
          void sharedWork.catch(() => undefined);
          settle({ answer: failure("stale", sessionSignal.aborted ? "The session closed." :
            generation.aborted ? "The entry changed while the job was running." : "The request was aborted.") });
        }
        try {
          callerSignal.addEventListener("abort", onAbort, { once: true });
          if (settled) return;
          cohort.controller.signal.addEventListener("abort", onAbort, { once: true });
        } catch (error) {
          void sharedWork.catch(() => undefined);
          settle({ error });
          return;
        }
        void (async (): Promise<void> => {
          try {
            const result = await sharedWork;
            if (settled) return;
            if (sessionClosed() || callerSignal.aborted) {
              onAbort();
              return;
            }
            const answer = handOut(result, trial);
            if (settled) return;
            if (sessionClosed() || callerSignal.aborted) {
              onAbort();
              return;
            }
            settle({ answer });
          } catch (error: unknown) {
            if (settled) return;
            if (error instanceof TrialExhausted) settle({ answer: failure("result", error.message), refused: true });
            else settle({ error });
          }
        })();
      });
    }

    if (existing) return awaitForCaller(existing.work);

    // Include the entire borrowed backing while compacting a small view.
    function compact(bytes: Uint8Array): Uint8Array {
      if (!trial) return new Uint8Array(bytes);
      const drop = trial.hold(bytes.buffer);
      let release: (() => void) | undefined;
      try {
        trial.debit("traversed", bytes.length);
        trial.checkpoint?.("compacting a job payload", bytes.length);
        release = trial.reserve(bytes.length);
        return new Uint8Array(bytes);
      } finally {
        release?.();
        drop();
      }
    }

    let offered: IJobOffer | undefined;
    async function produce(): ReturnType<AutoMovieCompiler["runJob"]> {
      if (cohortStale()) return failure("stale", "The session closed.");
      const admitted: boolean = await acquireGate(
        cohort.reserveBytes,
        cohort.controller.signal,
      );
      if (!admitted) return failure("stale", "The session closed or the request was aborted.");
      // The identity callback can throw or close the session. Transfer the
      // reservation to the cohort's finally block before invoking it.
      cohort.gateAcquired = true;
      if (trial) cohort.releaseAdmission = trial.reserve(cohort.reserveBytes, "admission");
      if (cohortStale()) return failure("stale", "The session closed or the request was aborted.");
      let stored: IAutoMovieCompilerStorage.IReadResult | null;
      trial?.dispatch("reads");
      trial?.checkpoint?.("reading a stored job");
      try {
        const bounded = storage.readBounded;
        const read = bounded ? undefined : storage.read;
        if (cohortStale()) return failure("stale", "The request expired before reading.");
        stored = bounded
          ? await bounded.call(storage, address, {
              maximumBytes,
              payload: !replace,
              signal: cohort.controller.signal,
            })
          : await read!.call(storage, address);
      } catch (error) {
        if (error instanceof TrialExhausted) throw error;
        return failure(cohortStale() ? "stale" : "storage", String(error));
      }
      if (cohortStale())
        return failure("stale", "The session closed during the read of the store.");
      let expected: string | null = null;
      if (stored !== null) {
        try {
          expected = stored.generation;
          if (typeof expected !== "string")
            return failure("storage", "Missing stored job generation.");
        } catch (error) {
          if (error instanceof TrialExhausted) throw error;
          return failure("storage", String(error));
        }
      }
      if (!replace && stored) {
        trial?.debit("attempts");
        trial?.checkpoint?.("restoring a stored job");
        let bytes: Uint8Array | null;
        let size: number;
        try {
          const payload = stored.bytes;
          size = stored.size;
          bytes = payload === null ? null : payloadView(payload);
        } catch (error) {
          if (error instanceof TrialExhausted) throw error;
          warnStorage(`The stored result at ${address} has an unreadable payload: ${String(error)}; rebuilding.`);
          return build(expected, true);
        }
        const length: number = bytes?.byteLength ?? 0;
        if (bytes === null) {
          if (size > maximumBytes) {
            warnStorage(
              `The stored result at ${address} holds ${size} bytes, exceeding the ${maximumBytes}-byte limit; rebuilding.`,
            );
          } else {
            warnStorage(
              `The stored result at ${address} reports ${size} bytes, but no payload bytes were read; rebuilding.`,
            );
          }
        } else if (size !== length) {
          warnStorage(
            `The stored result at ${address} reports ${size} bytes, but ${length} bytes were read; rebuilding.`,
          );
        } else if (size > maximumBytes) {
          warnStorage(
            `The stored result at ${address} holds ${size} bytes, exceeding the ${maximumBytes}-byte limit; rebuilding.`,
          );
        } else {
          return decide({
            product: { identity, bytes: compact(bytes) },
            source: "stored",
            generation: expected,
            warnings: structuredClone(warnings),
          }, "stored");
        }
      }
      return build(expected, !replace && stored !== null);
    }
    async function build(
      expected: string | null,
      fallback: boolean,
    ): ReturnType<AutoMovieCompiler["runJob"]> {
      if (cohortStale()) return failure("stale", "The request was aborted before the job ran.");
      let result: IAutoMovieCompilerJobRequest.IResult | IAutoMovieCompilerJobRequest.IFailure;
      if (fallback) trial?.dispatch("fallbacks");
      trial?.debit("attempts");
      trial?.dispatch("builds");
      trial?.checkpoint?.("building a job");
      try {
        if (cohortStale()) return failure("stale", "The request expired before the job ran.");
        result = await run.call(request, cohort.controller.signal);
        trial?.checkpoint?.("accepting a job result");
      } catch (error) {
        // A nested request can stop the same trial. That is no fault of the job.
        if (error instanceof TrialExhausted && !cohortStale()) throw error;
        return failure(cohortStale() ? "stale" : "run", String(error));
      }
      if (cohortStale())
        return failure("stale", "The session closed while the job ran.");
      let view: Uint8Array;
      try {
        if ("stage" in result)
          return failure("run", `${result.stage}: ${result.message}`);
        const reported = result.identity;
        if (reported !== identity)
          return failure("result", `The job reported the identity ${reported}.`);
        view = payloadView(result.bytes);
      } catch (error) {
        if (error instanceof TrialExhausted) throw error;
        return failure("result", `Unreadable job result: ${String(error)}.`);
      }
      if (view.byteLength > maximumBytes)
        return failure("result", `The result holds ${view.byteLength} bytes, and at most ${maximumBytes} are accepted.`);
      return decide(
        {
          product: {
            identity,
            // A small view must not hold an arbitrarily large allocation
            // through a suspended verifier or the publication queue.
            bytes: view.byteOffset === 0 &&
              bufferByteLength(view.buffer, "ordinary") === view.byteLength &&
              !RESIZABLE?.call(view.buffer)
              ? view : compact(view),
          },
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
      if (cohortStale() || !demand.callers) return failure("stale", "The request was aborted.");
      // The offer already owns the payload even if the copy budget is
      // exhausted. A later verifier can still accept it.
      const dropCandidate = trial?.hold(product.bytes.buffer);
      if (dropCandidate) {
        (cohort.releaseCandidates ??= new Set()).add(dropCandidate);
        sampleSession(trial, database.store, database.memory);
      }
      if (product.bytes.length > maxBytes - verifyingBytes)
        return failure("result", `The ${product.bytes.length}-byte verification copy exceeds the remaining ${maxBytes - verifyingBytes}-byte verification budget.`);
      const verdict = verifyCopy(request, verify, product.bytes, () => !cohortStale() && demand.callers > 0, trial);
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
      if (cohortStale()) {
        offered = undefined;
        return failure(
          "stale",
          `The session closed while verifying the ${origin} result.`,
        );
      }
      if (!demand.callers) return failure("stale", "The request was aborted.");
      trial?.checkpoint?.("accepting a verified job");
      if (refused !== null) {
        if (candidate.source !== "stored") return failure("result", refused);
        warnStorage(
          `The stored result at ${address} was refused by verification: ${refused}`,
        );
        offered = undefined;
        // A different verifier may still own the same stored candidate.
        // Release only this decision before starting its fresh fallback.
        if (dropCandidate) {
          cohort.releaseCandidates!.delete(dropCandidate);
          dropCandidate();
        }
        return build(candidate.generation, true);
      }
      if (candidate.source !== "fresh")
        return { success: true, value: product, ...beside() };
      // A failed conditional write ends this offer for every waiting caller.
      offered = undefined;
      trial?.dispatch("publications");
      trial?.debit("traversed", product.bytes.length);
      trial?.checkpoint?.("publishing a job", product.bytes.length);
      const release = trial?.reserve(product.bytes.length);
      try {
        const write = storage.store;
        let vetoed = false;
        const current = (): boolean => {
          if (!vetoed && (cohortStale() || !demand.callers)) vetoed = true;
          return !vetoed;
        };
        if (!current()) return failure("stale", "The request expired before publication.");
        const accepted: boolean = await write.call(storage, {
          current,
          address,
          // The storage implementation owns the publication buffer.
          // Other verifiers and callers still need the accepted candidate.
          bytes: new Uint8Array(product.bytes),
          expected: candidate.generation,
        });
        if (!accepted || !current())
          return failure("stale", "The session closed or another process stored a result.");
      } catch (error) {
        if (error instanceof TrialExhausted) throw error;
        return failure(cohortStale() ? "stale" : "storage", String(error));
      } finally {
        release?.();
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
    function finishMember(): void {
      --cohort.inFlightMembers;
      let failure: { error: unknown } | undefined;
      function clean(action: () => void): void {
        try { action(); } catch (error) { failure ??= { error }; }
      }
      if (trial) clean(() => sampleSession(trial, database.store, database.memory));
      clean(releaseIdle);
      if (cohort.inFlightMembers === 0) {
        clean(() => cohort.detachSessionAbort?.());
        cohort.detachSessionAbort = undefined;
        if (queue!.get(address)?.cohort === cohort) queue!.delete(address);
        if (queue!.size === 0) queues.delete(storage);
        if (cohort.gateAcquired) {
          cohort.gateAcquired = false;
          clean(() => cohort.releaseAdmission?.());
          clean(() => releaseGate(cohort.reserveBytes));
        }
      }
      if (failure) throw failure.error;
    }
    async function completeMember(): ReturnType<AutoMovieCompiler["runJob"]> {
      let answer: Awaited<typeof rawWork>;
      try {
        answer = await rawWork;
      } catch (cause) {
        try { finishMember(); } catch {
          // The original rejection identifies the work that failed.
        }
        throw cause;
      }
      finishMember();
      return answer;
    }
    const work = completeMember();
    cohort.verdicts.set(verify, { work, demand });
    queue.set(address, {
      work,
      ...(trial?.checkpoint && { budget: trial }),
      limit: maximumBytes,
      replace: share?.replace ?? !!replace,
      verify,
      cohort,
      get offered(): IJobOffer | undefined {
        return offered;
      },
    });
    return awaitForCaller(work);
  };
}

const RESIZABLE: (() => boolean) | undefined =
  Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "resizable")?.get;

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
  trial: IAutoMovieCompilerJobRequest.ITrial | undefined,
): Awaited<ReturnType<AutoMovieCompiler["runJob"]>> {
  if (!result.success) return structuredClone(result);
  const { value, warnings } = result;
  trial?.dispatch("handouts");
  trial?.debit("traversed", value.bytes.length);
  trial?.checkpoint?.("delivering a job", value.bytes.length);
  const release = trial?.reserve(value.bytes.length);
  try {
    return {
      ...result,
      value: { ...value, bytes: new Uint8Array(value.bytes) },
      ...(warnings ? { warnings: structuredClone(warnings) } : {}),
    };
  } finally {
    release?.();
  }
}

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

/** Join equal jobs of a session, and put a forced one behind the work before it. */
export function createJobQueue(
  database: IDatabase,
): (
  entry: string,
  request: IAutoMovieCompilerJobRequest,
) => ReturnType<AutoMovieCompiler["runJob"]> {
  const queues: Map<IAutoMovieCompilerStorage, Map<string, IPendingJob>> = new Map();
  return async function enqueue(
    entry: string,
    request: IAutoMovieCompilerJobRequest,
  ): ReturnType<AutoMovieCompiler["runJob"]> {
    const { name, identity, storage, maximumBytes, replace }: IAutoMovieCompilerJobRequest = request;
    const signal: AbortSignal = database.signal;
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
    function stale(): boolean {
      return signal.aborted || !database.snapshot(entry);
    }
    let offered: IJobOffer | undefined;
    async function produce(): ReturnType<AutoMovieCompiler["runJob"]> {
      if (stale()) return failure("stale", "The session closed.");
      let stored: IAutoMovieCompilerStorage.IStored | null;
      try {
        stored = await storage.read(address);
      } catch (error) {
        return failure(stale() ? "stale" : "storage", String(error));
      }
      if (stale())
        return failure("stale", "The session closed during the read of the store.");
      if (!replace && stored) {
        if (stored.size !== stored.bytes.length) {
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
        result = await request.run(signal);
      } catch (error) {
        return failure(stale() ? "stale" : "run", String(error));
      }
      if (stale())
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
      if (stale()) {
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
        if (!accepted || stale())
          return failure("stale", "The session closed or another process stored a result.");
      } catch (error) {
        return failure(stale() ? "stale" : "storage", String(error));
      }
      offered = { ...candidate, source: "published", warnings: structuredClone(warnings) };
      return { success: true, value: product, ...beside() };
    }

    if (stale()) return failure("stale", "The session is closed.");
    if (!Number.isSafeInteger(maximumBytes) || maximumBytes < 0)
      return failure("result", "The byte limit must be a nonnegative integer.");
    const address: string = jobAddress(name, identity, request.sdkIdentity);
    let queue: Map<string, IPendingJob> | undefined = queues.get(storage);
    if (!queue) queues.set(storage, (queue = new Map()));
    const prior: IPendingJob | undefined = queue.get(address);
    const share: IPendingJob | undefined = prior && (!replace || prior.replace) && prior.limit === maximumBytes
      ? prior
      : undefined;
    if (share && share.verify === request.verify)
      return handOut(await share.work);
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
      if (stale())
        return failure("stale", "The session closed before verifying the shared result.");
      if (candidate.warnings.length > 0)
        warnings.push(...structuredClone(candidate.warnings));
      return decide(candidate, "shared");
    }
    const work: ReturnType<AutoMovieCompiler["runJob"]> = share
      ? join(share)
      : (prior?.work.catch(() => undefined) ?? Promise.resolve()).then(produce);
    queue.set(address, {
      work,
      limit: maximumBytes,
      replace: share?.replace ?? !!replace,
      verify: request.verify,
      get offered(): IJobOffer | undefined {
        return offered;
      },
    });
    try {
      return handOut(await work);
    } finally {
      if (queue.get(address)?.work === work) queue.delete(address);
      if (queue.size === 0) queues.delete(storage);
    }
  };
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

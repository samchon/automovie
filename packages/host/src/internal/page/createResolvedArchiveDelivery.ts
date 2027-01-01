import type { AutoMovieCompiler, IAutoMovieCompilerJobRequest } from "@automovie/compiler";

import { PAGE_ARCHIVE_BYTES } from "./PAGE_ARCHIVE_BYTES";

/**
 * Share one compiler handout only among the HTTP writers for one program,
 * producer and input. These writers never mutate it. A forced request names
 * its repair generation: peers of that generation share one in-flight repair,
 * while a fresh generation supersedes an earlier one, and an older writer
 * cannot remove its successor.
 */
export function createResolvedArchiveDelivery(
  acquire: (bytes: number) => Promise<() => void>,
  signal: AbortSignal,
): (
  key: string,
  replace: boolean,
  run: () => Promise<IResult>,
  write: (result: IResult) => Promise<void>,
  trial?: IAutoMovieCompilerJobRequest.ITrial,
  generation?: string,
) => Promise<void> {
  const jobs: Map<string, IJob> = new Map();
  return async (key, replace, run, write, trial, generation) => {
    trial?.debit("dependencies");
    trial?.checkpoint?.("archive admission");
    let job = jobs.get(key);
    // A bounded caller owns its checkpoints. Ordinary and observing callers share work.
    const peer: boolean = job !== undefined &&
      (job.trial?.checkpoint ? job.trial : undefined) === (trial?.checkpoint ? trial : undefined) &&
      (!replace || (job.replace && generation !== undefined && job.generation === generation));
    if (!job || !peer) {
      const next: IJob = {
        replace,
        ...(generation === undefined ? {} : { generation }),
        writers: 0,
        result: acquire(PAGE_ARCHIVE_BYTES).then((release) => {
          next.release = release;
          if (trial) next.releaseAdmission = trial.reserve(PAGE_ARCHIVE_BYTES, "admission");
          signal.throwIfAborted();
          trial?.checkpoint?.("archive dispatch");
          return run();
        }),
      };
      jobs.set(key, next);
      job = next;
      if (trial) next.trial = trial;
    } else trial?.dispatch("joins");
    ++job.writers;
    const failures: unknown[] = [];
    try {
      const result = await job.result;
      signal.throwIfAborted();
      // The first writer adopts the handout. Later writers share that
      // backing even if its original HTTP request has disconnected.
      if (job.trial && result.success && !job.drop)
        job.drop = job.trial.hold(result.value.bytes.buffer);
      trial?.dispatch("writes");
      if (result.success) trial?.debit("traversed", result.value.bytes.length);
      trial?.checkpoint?.("archive delivery");
      await write(result);
    } catch (cause) {
      failures.push(cause);
    } finally {
      if (--job.writers === 0) {
        if (jobs.get(key) === job) jobs.delete(key);
        for (const release of [job.drop, job.releaseAdmission, job.release])
          try {
            release?.();
          } catch (error) {
            failures.push(error);
          }
      }
    }
    if (failures.length > 1)
      throw new AggregateError(failures, "Archive delivery failed.", { cause: failures[0] });
    if (failures.length) throw failures[0];
  };
}

type IResult = Awaited<ReturnType<AutoMovieCompiler["runJob"]>>;

interface IJob {
  readonly replace: boolean;
  readonly generation?: string;
  readonly result: Promise<IResult>;
  writers: number;
  release?: () => void;
  trial?: IAutoMovieCompilerJobRequest.ITrial;
  releaseAdmission?: () => void;
  drop?: () => void;
}

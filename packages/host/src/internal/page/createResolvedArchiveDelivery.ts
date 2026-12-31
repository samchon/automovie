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
    let job = jobs.get(key);
    const peer: boolean = job !== undefined &&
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
          return run();
        }),
      };
      jobs.set(key, next);
      job = next;
      if (trial) next.trial = trial;
    } else trial?.dispatch("joins");
    ++job.writers;
    try {
      const result = await job.result;
      signal.throwIfAborted();
      // The first writer adopts the handout. Later writers share that
      // backing even if its original HTTP request has disconnected.
      if (job.trial && result.success && !job.drop)
        job.drop = job.trial.hold(result.value.bytes.buffer);
      trial?.dispatch("writes");
      if (result.success) trial?.debit("traversed", result.value.bytes.length);
      await write(result);
    } finally {
      if (--job.writers === 0) {
        if (jobs.get(key) === job) jobs.delete(key);
        job.drop?.();
        job.releaseAdmission?.();
        job.release?.();
      }
    }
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

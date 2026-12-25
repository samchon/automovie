import { AutoMovieCompiler } from "@automovie/compiler";
import { afterAll, TestRunner } from "vitest";

/** Bounded cache per suite so long environment suites evict old answers instead of bloating V8 heap. */
const CAPACITY: number = 64 * 1024 * 1024;

let session: AutoMovieCompiler | undefined;
let owner: unknown;

function release(): void {
  session?.close();
  session = undefined;
  owner = undefined;
}

function active(): AutoMovieCompiler {
  const currentTest = TestRunner.getCurrentTest();
  const currentFile: unknown = currentTest?.file;
  if (
    session &&
    currentFile !== undefined &&
    owner !== undefined &&
    currentFile !== owner
  )
    release();
  if (!session) {
    if (!currentTest) afterAll(release);
    owner = currentFile;
    session = new AutoMovieCompiler({ capacity: CAPACITY });
  } else if (owner === undefined && currentFile !== undefined) {
    owner = currentFile;
  }
  return session;
}

/** Keep one-shot environment publications live for the suite's dependent reads. */
export const environmentCompiler: Pick<
  AutoMovieCompiler,
  "environment" | "model"
> & { close(): void } = {
  get environment(): AutoMovieCompiler["environment"] {
    return active().environment;
  },
  get model(): AutoMovieCompiler["model"] {
    return active().model;
  },
  close: release,
};

import { AutoMovieCompiler } from "@automovie/compiler";
import { afterAll, onTestFinished, TestRunner } from "vitest";

let session: AutoMovieCompiler | undefined;

function active(): AutoMovieCompiler {
  if (!session) {
    const release = TestRunner.getCurrentTest() ? onTestFinished : afterAll;
    release((): void => {
      session?.close();
      session = undefined;
    });
    session = new AutoMovieCompiler();
  }
  return session;
}

/** Keep one-shot environment publications live for the suite's dependent reads. */
export const environmentCompiler: Pick<
  AutoMovieCompiler,
  "environment" | "model"
> = {
  get environment(): AutoMovieCompiler["environment"] {
    return active().environment;
  },
  get model(): AutoMovieCompiler["model"] {
    return active().model;
  },
};

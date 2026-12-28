import { AutoMovieCompiler } from "@automovie/compiler";
import { types } from "node:util";

import { suiteCompiler } from "./suiteCompiler";

/** Bounded cache per suite so long environment suites evict old answers. */
const { active, close } = suiteCompiler(
  () => new AutoMovieCompiler({ capacity: 64 * 1024 * 1024, brands: types }),
);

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
  close,
};

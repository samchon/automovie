import { AutoMovieCompilerModel } from "@automovie/compiler";
import { types } from "node:util";

import { suiteCompiler } from "../../../internal/test/archetypes/suiteCompiler";

/** Bound the cache while keeping publications live for their dependent reads. */
const { active, close } = suiteCompiler(
  () => new AutoMovieCompilerModel({ capacity: 64 * 1024 * 1024, brands: types }),
);

export const archetypeFamilyCompiler = {
  get model(): AutoMovieCompilerModel {
    return active();
  },
  close,
};

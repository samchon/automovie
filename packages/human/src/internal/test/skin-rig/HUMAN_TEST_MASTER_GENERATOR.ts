import type { IAutoMovieCompilerGenerator } from "@automovie/compiler";

import { createHumanTestMasterGenerator } from "./createHumanTestMasterGenerator";

/**
 * Test-only compiler generator registering pure invariant queries for full-human
 * master surfaces and bound skins so `@automovie/compiler`'s bounded
 * `IAutoMovieCompilerSharedStore` shares immutable fixtures across test files
 * with canonical content keying and per-reader copy isolation.
 */
export const HUMAN_TEST_MASTER_GENERATOR: IAutoMovieCompilerGenerator =
  createHumanTestMasterGenerator();

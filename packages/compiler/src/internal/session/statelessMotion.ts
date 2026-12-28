import type { IAutoMovieCompilerMotion } from "@automovie/interface";

import { installMotion } from "../placed-continuity/installMotion";

/**
 * Return the operations of motion that read their input alone, without opening a compiler
 * session or registering queries.
 */
export function statelessMotion(): IAutoMovieCompilerMotion {
  return installMotion()();
}

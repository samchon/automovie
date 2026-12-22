import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IRefusal } from "./IRefusal";

/** State why a stage leaves one placed action out. */
export function refuseAction(
  { performer, action, entry }: Reader.IAction,
  errors: readonly IAutoMovieCompilerFinding[],
): IRefusal {
  return { performer, action, entry, errors };
}

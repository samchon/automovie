import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import { stagedFinding } from "../staged-motion/stagedFinding";


/** One finding of the cut of time. */
export function cutFinding(
  finding: Parameters<typeof stagedFinding>[1],
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  return stagedFinding("AutoMovieKinematicsPhaseCut.cut", finding);
}

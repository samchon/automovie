import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import { timesFinding } from "../path-timing/timesFinding";

/** One finding of the cut of time. */
export function cutFinding(
  finding: Parameters<typeof timesFinding>[1],
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  return timesFinding("AutoMovieKinematicsPhaseCut.cut", finding);
}

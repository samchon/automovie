import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import { refuseWay } from "../path-laying/refuseWay";

/** One finding against a question about a rig. */
export function refuseAsking(
  segments: readonly (string | number)[],
  finding: Parameters<typeof refuseWay>[1],
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  return refuseWay(
    "AutoMovieKinematicsRigAsking.ask",
    finding,
    segments,
  ).errors[0]!;
}

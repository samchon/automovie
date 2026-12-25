import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseWay } from "../path-laying/refuseWay";

/** Refuse a frame that has no place, with what stands against it. */
export function refuseFrame(
  kind: "missing" | "unsupported",
  value: number | string | null,
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>> {
  return refuseWay("AutoMovieKinematicsFrameReading.place", {
    kind,
    value,
    expected,
    reason,
    fix,
  });
}

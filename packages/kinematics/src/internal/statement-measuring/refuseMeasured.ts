import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseWay } from "../path-laying/refuseWay";

/** Refuse a statement that has no numbers on a pose, with what stands against it. */
export function refuseMeasured(
  statement: number,
  kind: "conflict" | "missing" | "uncalculated" | "undecided" | "unsupported",
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>> {
  return refuseWay(
    "AutoMovieKinematicsStatementMeasuring.measure",
    { kind, value: null, expected, reason, fix },
    ["statements", statement],
  );
}

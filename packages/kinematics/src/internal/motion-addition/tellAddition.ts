import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";

/** Tell what is wrong with one addition, or with one manner whose spread is drawn, by the number of its statement. */
export function tellAddition(
  statement: number,
  finding: Parameters<typeof refuseWay>[1],
  severity: StagedFinding["severity"] = "error",
): StagedFinding {
  const [told] = refuseWay("AutoMovieKinematicsMotionAddition.add", finding, [
    "statements",
    statement,
  ]).errors;
  return { ...told!, severity };
}

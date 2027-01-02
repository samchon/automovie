import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";

/** Tell what is wrong with one addition, or with one manner whose spread is drawn, by the number of its statement. */
export function tellAddition(
  statement: number,
  finding: Parameters<typeof refuseWay>[1],
  severity: StagedFinding["severity"] = "error",
  field?: string,
): StagedFinding {
  const [told] = refuseWay("AutoMovieKinematicsMotionAddition.add", finding,
    field === undefined ? ["statements", statement] : ["statements", statement, field],
  ).errors;
  return { ...told!, severity };
}

import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";

/**
 * Tell what of a request for a way is laid otherwise than it was asked. A value that nobody
 * stated and that is assumed is a warning.
 *
 * @param target Number of the target in the request, or the field that is meant.
 */
export function tellApproach(
  finding: Parameters<typeof refuseWay>[1],
  target: number | "from" | "over",
): StagedFinding {
  const told: StagedFinding = refuseWay(
    "AutoMovieKinematicsApproachLaying.lay",
    finding,
    typeof target === "number" ? ["targets", target] : [target],
  ).errors[0]!;
  return finding.kind === "missing" ? { ...told, severity: "warning" } : told;
}

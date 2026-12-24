import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";

/**
 * Tell what is wrong with poses that are joined all the same.
 *
 * @param body Number of the body that it concerns, `null` for all.
 * @param severity An error where the curves miss something that was solved, and a warning
 *   where they meet everything by something that nobody stated.
 */
export function tellJoin(
  finding: Parameters<typeof refuseWay>[1],
  body: number | null,
  severity: StagedFinding["severity"] = "error",
): StagedFinding {
  const [told] = refuseWay(
    "AutoMovieKinematicsPoseJoining.join",
    finding,
    body === null ? [] : ["bodies", body],
  ).errors;
  return { ...told!, severity };
}

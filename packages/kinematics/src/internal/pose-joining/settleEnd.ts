import type { AutoMovieKinematicsPoseJoining } from "../../services/AutoMovieKinematicsPoseJoining";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { tellJoin } from "./tellJoin";

/**
 * The second at which the curves are nothing beyond a solved pose, or `null` when they end
 * at that pose.
 *
 * @param knot Second of the first or of the last pose.
 * @param way -1 for the first one and 1 for the last one.
 */
export function settleEnd(
  end: AutoMovieKinematicsPoseJoining.IEnd,
  knot: number,
  way: -1 | 1,
  told: StagedFinding[],
): number | null {
  if (end.type === "kept") return null;
  if (way * (end.second - knot) > 0) return end.second;
  told.push(tellJoin({
    kind: "conflict",
    value: end.second,
    expected: `A second ${way < 0 ? "before" : "behind"} ${knot} s`,
    reason: `The correction shall be nothing at ${end.second} s, and a pose is solved for ${knot} s. No time is left to ${way < 0 ? "grow" : "fade"}, so it ${way < 0 ? "begins" : "ends"} with that pose.`,
    fix: "Let the correction begin earlier or end later.",
  }, null));
  return null;
}

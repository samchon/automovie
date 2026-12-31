import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";

/** Keep a playable orientation while identifying the first interval lacking a proof. */
export function projectionWarning(
  producer: string,
  index: number,
  degrees: number,
  start: number,
  end: number,
): StagedFinding {
  return stagedFinding(producer, {
    kind: "undecided",
    severity: "warning",
    segments: ["pieces", index, "attitude"],
    value: [start, end],
    expected: `A defined orientation within ${degrees} degrees of the corrected direction`,
    reason: `The normalized direction could not be confirmed from ${start} s to ${end} s. The movement keeps the fitted orientation.`,
    fix: "Split the correction there or keep its quaternion away from zero.",
  });
}

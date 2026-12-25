import type { StagedFinding } from "../staged-answers/StagedFinding";
import { tellApproach } from "./tellApproach";

/** Take the share at which a movement is fastest, or the nearest one that the eased step has. */
export function settlePeak(
  peak: number,
  target: number,
  findings: StagedFinding[],
): number {
  if (peak >= 1 / 3 && peak <= 2 / 3) return peak;
  const nearest: number = peak > 2 / 3 ? 2 / 3 : 1 / 3;
  findings.push(
    tellApproach(
      {
        kind: "range",
        value: peak,
        expected: "A share from one third to two thirds",
        reason: `A movement shall be fastest at a share of ${peak} of its time. It is fastest at ${nearest}.`,
        fix: "State a share between them.",
      },
      target,
    ),
  );
  return nearest;
}

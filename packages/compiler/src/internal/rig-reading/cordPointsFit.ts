import type { IRigFinding } from "./IRigFinding";
import { rigFinding } from "./rigFinding";

/** Each point needs three entries in the flat coordinate array (ECMA-262 ArrayCreate). */
const MAX_POINTS: number = 0xffff_ffff / 3;

/** Report an unrepresentable subdivision before trying to enumerate its points. */
export function cordPointsFit(
  count: number,
  report: IRigFinding[],
  segments: IRigFinding["segments"],
): boolean {
  if (count > 0 && count <= MAX_POINTS) return true;
  report.push(rigFinding({
    kind: "range",
    segments,
    value: count,
    expected: `A cord with at most ${MAX_POINTS} points`,
    reason: `The required ${count} points cannot be stored in the cord's coordinate array.`,
    fix: "Check the cord length and deviation in metres or divide it into shorter spans.",
  }));
  return false;
}

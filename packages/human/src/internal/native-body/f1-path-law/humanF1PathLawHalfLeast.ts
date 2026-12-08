import { computeHumanTurnHalfLeast } from "../turn-law/computeHumanTurnHalfLeast";

/**
 * The least half length of a turn whose sections stay apart on the concave
 * side, mm (`computeHumanTurnHalfLeast`: `(15 / 16) * angle * reach`).
 */
export function humanF1PathLawHalfLeast(angle: number, reach: number): number {
  return computeHumanTurnHalfLeast(angle, reach);
}

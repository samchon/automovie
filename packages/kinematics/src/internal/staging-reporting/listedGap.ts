import type { IPairLaw } from "./IPairLaw";

/**
 * The distance below which a pair is told although it keeps its law.
 *
 * A stated touch is always told. Of all other pairs only those that break their law are, unless
 * the report is asked for what came near. Then two that keep a distance are told from twice that
 * distance on, so that an author sees where the room is short, and two that may touch are told
 * when they do. It is a rule of display and changes no answer.
 *
 * @param near Whether the report is asked for pairs that came near.
 */
export function listedGap(
  { gap, slack, statement, type }: IPairLaw,
  near: boolean,
): number {
  if (type === "clear") return near ? Math.max(gap, 2 * gap) : gap;
  // What lies within the slack of its gap is accepted, so this one leaves only a touch.
  return type === "solid" && (near || statement >= 0) ? 2 * slack : gap;
}

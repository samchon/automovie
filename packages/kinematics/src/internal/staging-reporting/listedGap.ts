import type { IPairLaw } from "./IPairLaw";

/**
 * The distance below which a pair is told although it keeps its law.
 *
 * Two that keep a distance are told from twice that distance on, so that an author sees where
 * the room is short. Two that may touch are told when they do. It is a rule of display and
 * changes no answer.
 */
export function listedGap({ gap, slack, type }: IPairLaw): number {
  if (type === "clear") return Math.max(gap, 2 * gap);
  // A proof accepts what lies within the slack of its gap, so this one leaves only a touch.
  return type === "solid" ? 2 * slack : gap;
}

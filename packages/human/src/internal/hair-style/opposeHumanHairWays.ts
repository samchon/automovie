import { HUMAN_HAIR_WAYS } from "./HUMAN_HAIR_WAYS";
import type { IHumanHairLead } from "./IHumanHairLead";

/**
 * Whether two locks set off in opposite directions, as they do at a whorl or
 * where a fringe parts from the crown. A blend of the two would lead nowhere.
 */
export function opposeHumanHairWays(
  a: Pick<IHumanHairLead, "ways">,
  b: Pick<IHumanHairLead, "ways">,
): boolean {
  const left: Float64Array = a.ways;
  const right: Float64Array = b.ways;
  let dot: number = 0;
  let first: number = 0;
  let second: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    const one: number = left[AWAY + axis]! - left[axis]!;
    const other: number = right[AWAY + axis]! - right[axis]!;
    dot += one * other;
    first += one * one;
    second += other * other;
  }
  return dot < OPPOSED * Math.sqrt(first * second);
}

/** A quarter of the way, over which its first direction is read. */
const AWAY: number = 4 * Math.floor((HUMAN_HAIR_WAYS - 1) / 4);

/** ESTIMATE: cosine of the angle from which two ways are opposed, 120 degrees. */
const OPPOSED: number = -0.5;

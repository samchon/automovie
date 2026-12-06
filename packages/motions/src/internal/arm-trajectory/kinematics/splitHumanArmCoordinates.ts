import { HUMAN_ARM_DIMENSIONS } from "./HUMAN_ARM_DIMENSIONS";

/**
 * Each arm's coordinates from a concatenation.
 */
export function splitHumanArmCoordinates(q: readonly number[]): number[][] {
  const out: number[][] = [];
  for (let i: number = 0; i < q.length; i += HUMAN_ARM_DIMENSIONS)
    out.push(q.slice(i, i + HUMAN_ARM_DIMENSIONS));
  return out;
}

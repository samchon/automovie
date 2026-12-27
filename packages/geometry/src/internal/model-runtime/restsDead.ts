import type { IClosure } from "./IClosure";

/**
 * Tell whether a loop rests at a dead centre, where the followed joint does not change the
 * distance that the loop keeps, and so could go either way.
 */
export function restsDead(
  { miss, met, probe }: Pick<IClosure, "miss" | "met" | "probe">,
): boolean {
  const driven: number = Math.abs(miss(probe, 0) - miss(-probe, 0));
  return Math.abs(miss(0, probe) - miss(0, -probe)) <=
    Math.max(driven * RANK, 2 * met);
}

/** The part of the driving joint's effect on the distance below which the followed one has none. */
const RANK: number = 1e-6;

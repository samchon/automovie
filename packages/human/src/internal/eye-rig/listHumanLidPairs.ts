import type { HumanLidMotion } from "./HumanLidMotion";

/**
 * Every two motions that can act together. The eye looks to one of two opposite
 * sides, so those are no pair.
 */
export function listHumanLidPairs(
  motions: readonly HumanLidMotion[],
): readonly (readonly [HumanLidMotion, HumanLidMotion])[] {
  return motions.flatMap((a: HumanLidMotion, n: number): (readonly [HumanLidMotion, HumanLidMotion])[] =>
    motions.slice(n + 1).flatMap((b: HumanLidMotion): (readonly [HumanLidMotion, HumanLidMotion])[] =>
      "axis" in a && "axis" in b && a.axis === b.axis ? [] : [[a, b]]));
}

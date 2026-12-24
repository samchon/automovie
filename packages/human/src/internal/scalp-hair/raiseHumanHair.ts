import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";

/**
 * Raise a point of a hair onto the head's own skin, where it lies under it.
 *
 * @param points Places from the centre of the head, three numbers each.
 * @param at First number of the point.
 * @param cranium Head whose skin carries the hair.
 */
export function raiseHumanHair(
  points: Float64Array,
  at: number,
  cranium: Pick<IHumanHairCranium, "radius">,
): void {
  const far: number = Math.hypot(points[at]!, points[at + 1]!, points[at + 2]!);
  const skin: number | null = cranium.radius([
    points[at]! / far,
    points[at + 1]! / far,
    points[at + 2]! / far,
  ]);
  if (skin === null || far >= skin + LAYER) return;
  for (let axis: number = 0; axis < 3; ++axis)
    points[at +
    axis]! *= (skin +
    LAYER) / far;
}

/** Height of the hair over the skin, that of the lowest hair of a comb, metres. */
const LAYER: number = 0.00055;

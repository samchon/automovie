import { WARDROBE_FOOT_BISECTIONS } from "./WARDROBE_FOOT_BISECTIONS";

/**
 * Bound a fitted lean to a thousandth of a degree without coarsening the
 * original relative precision for small angles. Keep the tolerance positive
 * when dividing a subnormal bracket by the number of subdivisions.
 */
export function wardrobeFootAngleResolution(degrees: number): number {
  return Math.max(
    Number.MIN_VALUE,
    Math.min(0.001, degrees / 2 ** WARDROBE_FOOT_BISECTIONS),
  );
}

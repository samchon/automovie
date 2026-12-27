import { roundHumanSection } from "./roundHumanSection";

/**
 * Outline under the marks of the trunk, in units of the two half axes.
 *
 * The inward wave r = 1 + s sin²(2θ) turns concave on the diagonal when
 * 1 + 9s < 0. A tape bridges the hollow while the skin follows it.
 * Keep the same axes and diagonal q = 1 + s on a convex rounded diamond.
 *
 * Derived: smooth the diamond |x| + |y| = 1 by replacing each absolute
 * value with sqrt(x² + e²) and choose the level through (1, 0). Squaring
 * twice gives x² + y² - c(x² - y²)² = 1 - c, where c = 1 - q² lies
 * between 0 and 1/2. The inner root is the convex level set. At the
 * ellipse its first variation is the original sin²(2θ).
 *
 * @param square Relative departure from an ellipse on the diagonal.
 * @returns Radius for the cosine and sine divided by the respective half axes.
 */
export function roundHumanTrunkSection(
  square: number,
): ReturnType<typeof roundHumanSection> {
  if (square >= 0) return roundHumanSection(square);
  const diagonal: number = (1 + square) * (1 + square);
  const bend: number = 4 * diagonal * (1 - diagonal);
  return (across, ahead) => {
    const x: number = across * across;
    const y: number = ahead * ahead;
    const sum: number = x + y;
    const difference: number = x - y;
    return Math.sqrt(2 * diagonal / (sum + Math.sqrt(sum * sum - bend * difference * difference)));
  };
}

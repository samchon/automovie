import { HUMAN_SQUARE_LIMITS } from "./HUMAN_SQUARE_LIMITS";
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
 * An authored corner can lie inside the diamond. Beyond the fitter's
 * innermost oval extend each ray by its tangent in q. Its logarithmic
 * slope (d - b) / (d (1 - b)), where b = 2q² - 1 and b ≤ d ≤ 1,
 * lies between zero at an axis and one at the diagonal. Thus each ray
 * remains positive, with both axes fixed and the diagonal exactly q.
 *
 * @param square Relative departure from an ellipse on the diagonal.
 * @returns Radius for the cosine and sine divided by the respective half axes.
 */
export function roundHumanTrunkSection(
  square: number,
): ReturnType<typeof roundHumanSection> {
  if (square === 0) return roundHumanSection(0);
  if (square > 0) {
    // The outward quartic x² + y² - k x²y² = 1 has the same first
    // variation 4x²y² at the ellipse as the inward oval. Set k by
    // the diagonal q, evaluating 1 - k without cancellation near √2.
    const q = 1 + square;
    const spare = (2 - q * q) / (q * q);
    return (across, ahead) => {
      const x = across * across;
      const y = ahead * ahead;
      const difference = x - y;
      const root = Math.sqrt(difference * difference + 4 * x * y * spare * spare);
      return Math.sqrt(2 / (x + y + root));
    };
  }
  if (square < HUMAN_SQUARE_LIMITS[0]) {
    const edge = 1 + HUMAN_SQUARE_LIMITS[0];
    const b = 2 * edge * edge - 1;
    const q = 1 + square;
    return (across, ahead) => {
      const x = across * across;
      const y = ahead * ahead;
      const sum = x + y;
      const d = Math.sqrt(b * b + (1 - b * b) * 4 * x * y / (sum * sum));
      const slope = (d - b) / (d * (1 - b));
      return (edge * (1 - slope) + q * slope) * Math.sqrt(2 / (sum * (1 + d)));
    };
  }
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

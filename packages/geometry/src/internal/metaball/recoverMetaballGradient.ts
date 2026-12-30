import type { AutoMovieVector3Tuple, IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { gcd } from "../exact-polynomials/motionKeyFraction/gcd";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import type { IEvaluateMetaballObserver } from "./IEvaluateMetaballObserver";
import type { IMetaballSupport } from "./IMetaballSupport";

/**
 * Recover a tiny gradient before rounding its components.
 *
 * In common grid units the six length factors in the numerator cancel
 * those of the denominator. Keep one denominator for the three sums.
 */
export function recoverMetaballGradient(
  root: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
  point: Readonly<AutoMovieVector3Tuple>,
  gradient: AutoMovieVector3Tuple,
  observe?: IEvaluateMetaballObserver,
): AutoMovieVector3Tuple {
  const sum: bigint[] = [0n, 0n, 0n];
  let denominator: bigint = 1n;
  function visit(node: IAutoMovieMeshQueryHierarchy<IMetaballSupport>): void {
    observe?.onNodeVisit?.();
    for (let i: number = 0; i < 3; ++i)
      if (point[i]! < node.low[i]! || point[i]! > node.high[i]!) return;
    if (node.type === "branch") {
      visit(node.left);
      visit(node.right);
      return;
    }
    for (const { centre, radius, strength } of node.triangles) {
      observe?.onSupportTest?.();
      const grid: bigint[] = finiteBinary64Grid([
        ...point, centre[0]!, centre[1]!, centre[2]!, radius, strength,
      ]);
      const square: bigint = grid[6]! * grid[6]!;
      let gap: bigint = square;
      for (let i: number = 0; i < 3; ++i) {
        const d: bigint = grid[i]! - grid[i + 3]!;
        grid[i] = d;
        gap -= d * d;
      }
      if (gap <= 0n || gap === square) continue;
      const divisor: bigint = square * square * square;
      const shared: bigint = gcd(denominator, divisor);
      const scale: bigint = divisor / shared;
      const factor: bigint = -6n * grid[7]! * gap * gap * (denominator / shared);
      for (let i: number = 0; i < 3; ++i) sum[i] = sum[i]! * scale + grid[i]! * factor;
      denominator *= scale;
    }
  }
  visit(root);
  const scaled: AutoMovieVector3Tuple = [0, 0, 0];
  let largest: bigint = 0n;
  for (let i: number = 0; i < 3; ++i) {
    const numerator: bigint = sum[i]!;
    gradient[i] = roundMotionKeyFraction({ numerator, denominator });
    if (numerator > largest) largest = numerator;
    if (-numerator > largest) largest = -numerator;
  }
  if (largest > 0n)
    for (let i: number = 0; i < 3; ++i)
      scaled[i] = roundMotionKeyFraction({ numerator: sum[i]!, denominator: largest });
  return scaled;
}

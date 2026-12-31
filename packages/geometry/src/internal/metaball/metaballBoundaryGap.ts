import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";

/** Round the positive gap after exact subtraction. Null marks interior underflow. */
export function metaballBoundaryGap(
  px: number,
  py: number,
  pz: number,
  centre: ArrayLike<number>,
  radius: number,
): number | null {
  const grid: bigint[] = finiteBinary64Grid([
    px, py, pz, centre[0]!, centre[1]!, centre[2]!, radius,
  ]);
  const square: bigint = grid[6]! * grid[6]!;
  let gap: bigint = square;
  for (let i: number = 0; i < 3; ++i) {
    const delta: bigint = grid[i]! - grid[3 + i]!;
    gap -= delta * delta;
  }
  if (gap <= 0n) return 0;
  const ratio: number = roundMotionKeyFraction({ numerator: gap, denominator: square });
  return ratio === 0 ? null : ratio;
}

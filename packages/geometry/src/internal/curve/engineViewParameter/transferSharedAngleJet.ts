import { MINIMUM_NORMAL_BINARY64 } from "../../binary64/MINIMUM_NORMAL_BINARY64";
import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";

/**
 * Read the transfer jet of two angle maps sharing an endpoint.
 *
 * The common square-root factor cancels; absent where the root ratio
 * overflows. `common`, `other` and `reach` are the station's distances from
 * the shared, source-other and target-other endpoints; `shift` is target
 * less source other endpoint.
 */
export function transferSharedAngleJet(
  common: number,
  other: number,
  reach: number,
  shift: number,
): [number, number] | null {
  if (other <= 0 || reach < 0 || common < 0) return null;
  const root: number = Math.sqrt(other);
  const targetRoot: number = Math.sqrt(reach);
  const first: number = targetRoot / root;
  if (first === Infinity) return null;
  if (common === 0) return [first, 0];
  const commonRoot: number = Math.sqrt(common);
  const ratio: number = shift / other / 2;
  const roots: number = commonRoot / root;
  if (Math.abs(ratio) >= MINIMUM_NORMAL_BINARY64 && Math.abs(ratio) < Infinity &&
      roots >= MINIMUM_NORMAL_BINARY64 && roots < Infinity) {
    const second: number = ratio * roots;
    return Math.abs(second) === Infinity ? null : [first, second];
  }
  // The separate ratios can have opposite extreme exponents. Their product
  // has no remaining grid units, so round the combined quotient once.
  const grid: bigint[] = finiteBinary64Grid([shift, commonRoot, other, root]);
  const second: number = roundMotionKeyFraction({
    numerator: grid[0]! * grid[1]!,
    denominator: 2n * grid[2]! * grid[3]!,
  });
  return Math.abs(second) === Infinity ? null : [first, second];
}

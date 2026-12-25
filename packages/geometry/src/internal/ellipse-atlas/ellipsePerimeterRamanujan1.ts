import { powBinary64 } from "../binary64/binary64Operations/powBinary64";

// Ramanujan I as in pascalorg/editor d1a23f1d2fff,
// packages/viewer/src/systems/column/column-geometry.ts:49-52.
// Keep the actual semi-axes here, including zero, without the UV size floor.

/**
 * Approximate the perimeter in the semi-axes' unit by Ramanujan's first formula.
 *
 * Both axes may be zero. A negative axis or an unrepresentable perimeter throws.
 *
 * @reference [Pascal Editor](https://github.com/pascalorg/editor): the use of the
 * formula
 */
export function ellipsePerimeterRamanujan1(a: number, b: number): number {
  if (a < 0 || b < 0) throw new Error("Ellipse semi-axes must be nonnegative.");
  const scale: number = Math.max(a, b);
  if (scale === 0) return 0;
  const product: number = (3 * a + b) * (a + 3 * b);
  // The upper bound detects overflow of this code's own product, not an
  // invalid input, and selects the scaled form.
  if (product !== Infinity && product >= powBinary64(2, -1022))
    return Math.PI * (3 * (a + b) - Math.sqrt(product));

  // The direct product can leave the normal range before the perimeter does.
  const ratio: number = Math.min(a, b) / scale;
  const perimeter: number =
    scale *
    (Math.PI * (3 * (1 + ratio) - Math.sqrt((3 + ratio) * (1 + 3 * ratio))));
  // Detects overflow of this code's own rescaled result, not an invalid input.
  if (perimeter === Infinity)
    throw new Error("Ellipse perimeter is outside the binary64 range.");
  return perimeter;
}

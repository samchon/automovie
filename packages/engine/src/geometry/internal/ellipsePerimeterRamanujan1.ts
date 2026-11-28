/*
 * Ramanujan's first ellipse perimeter approximation,
 * pi (3 (a + b) - sqrt((3a + b)(a + 3b))), in the semi-axes' own unit.
 *
 * Human anatomy, population access, log rolls and the necklace inversion share
 * this expression and keep their own unit and inversion. The direct product
 * is used whenever it stays normal and finite, which reproduces every former
 * caller bit for bit. When that product would underflow or overflow, the
 * expression is homogeneous of degree one, so scaling by the larger semi-axis
 * keeps the perimeter representable.
 */
export function ellipsePerimeterRamanujan1(a: number, b: number): number {
  if (a < 0 || b < 0) throw new Error("Ellipse semi-axes must be nonnegative.");
  const scale: number = Math.max(a, b);
  if (scale === 0) return 0;
  const product: number = (3 * a + b) * (a + 3 * b);
  // The upper bound detects overflow of this code's own product, not an
  // invalid input, and selects the scaled form.
  if (product !== Infinity && product >= 2 ** -1022)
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

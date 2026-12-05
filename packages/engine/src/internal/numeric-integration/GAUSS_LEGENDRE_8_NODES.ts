/**
 * Abscissas of the eight-point Gauss-Legendre rule on [-1, 1], ascending
 * (Abramowitz and Stegun, table 25.4).
 *
 * Curve length, cubic oval, split seam, view-section and spectral quadrature
 * share this table; each keeps its own panels, affine map and summation order.
 */
export const GAUSS_LEGENDRE_8_NODES: readonly number[] = Object.freeze([
  -0.9602898564975363, -0.7966664774136267, -0.525532409916329,
  -0.1834346424956498, 0.1834346424956498, 0.525532409916329,
  0.7966664774136267, 0.9602898564975363,
]);

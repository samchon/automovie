/*
 * The eight-point Gauss-Legendre rule on [-1, 1], Abramowitz and Stegun table
 * 25.4.
 *
 * Curve length, cubic oval, split seam and view-section quadrature share this
 * immutable table. Each consumer keeps its own panel partition, affine map and
 * accumulation order, so sharing the data leaves every sum bit-identical.
 */
export namespace gaussLegendre8 {
  /*
   * The abscissas, in ascending order.
   */
  export const NODES: readonly number[] = Object.freeze([
    -0.9602898564975363, -0.7966664774136267, -0.525532409916329,
    -0.1834346424956498, 0.1834346424956498, 0.525532409916329,
    0.7966664774136267, 0.9602898564975363,
  ]);

  /*
   * Positive weights paired index by index with `NODES`, from the same table.
   * They sum to two, the length of [-1, 1].
   */
  export const WEIGHTS: readonly number[] = Object.freeze([
    0.1012285362903763, 0.2223810344533745, 0.3137066458778873,
    0.362683783378362, 0.362683783378362, 0.3137066458778873,
    0.2223810344533745, 0.1012285362903763,
  ]);
}

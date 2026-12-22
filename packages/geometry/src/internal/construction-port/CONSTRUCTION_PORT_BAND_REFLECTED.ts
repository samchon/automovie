/**
 * The part's reading nodes `(lambda, kappa)`: Hestenes' reflection.
 *
 * M. R. Hestenes, "Extension of the range of a differentiable function",
 * Duke Math. J. 8, 1941. `sum kappa = 1`, `sum kappa lambda = -1` and `sum
 * kappa lambda^2 = 1`, so `sum kappa F(x + lambda t m)` matches the 2-jet of
 * `F(x - t m)` at the rail while reading only the rail and kept side. Nodes
 * 0, 1/2 and 1 read as far past the rail as the host past the port curve.
 */
export const CONSTRUCTION_PORT_BAND_REFLECTED: readonly (readonly [number, number])[] = [
  [0, 6],
  [0.5, -8],
  [1, 3],
];

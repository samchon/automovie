/**
 * Station-only scalar jet carrying at least value and first station derivative
 * `[v, dv/ds]`. Accepts both 2-element first-order jets and full 6-element
 * `IAutoMovieConicFieldJet.IJet` tuples without copying.
 */
export type ChainScalarJet1 = readonly [number, number, ...number[]];

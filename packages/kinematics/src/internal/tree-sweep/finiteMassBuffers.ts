/**
 * Mass derivative and turning buffers certified during production in `sweepMass`
 * to contain only finite entries across all freedom columns.
 *
 * Consumers contracting zero joint rates may safely skip columns `>= 6` in O(1)
 * only for buffers present in this set, falling back to full-width contraction
 * otherwise so IEEE-754 `Infinity * 0 -> NaN` semantics remain exact.
 */
export const FINITE_MASS_BUFFERS: WeakSet<Float64Array> = new WeakSet<Float64Array>();

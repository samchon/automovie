/**
 * Choose the scale at which a rigid motion's partial sums stay finite.
 *
 * `extent` is the largest magnitude among the coordinates and the translation.
 * A coordinate sums at most six terms of that size, so an eighth is enough.
 */
export function scaleCurveTransform(extent: number): number {
  return extent > Number.MAX_VALUE / 8 ? 0.125 : 1;
}

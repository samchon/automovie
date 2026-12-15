/**
 * Native parameters at sixteenths of a circular quadrant.
 *
 * Tangent and polar angles turn together on a circle. Normalizing both
 * extents by their maximum makes every radius share this partition.
 * Generated with turned(1, 1, Math.SQRT2 - 1, i / 16) for interior points
 * to preserve the bisection rounding used by the quadrature panels.
 */
export const CIRCLE_TURN_PARAMETERS: readonly number[] = Object.freeze([
  0, 0.06809028745389387, 0.1338281611671268, 0.1976354917542703,
  0.259891532474145, 0.3209426235484575, 0.3811103591189875, 0.4406986465049433,
  0.4999999999999999, 0.5593013534950566, 0.6188896408810123, 0.6790573764515422,
  0.7401084675258549, 0.8023645082457296, 0.866171838832873, 0.9319097125461058,
  1,
]);

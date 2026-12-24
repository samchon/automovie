/**
 * The cost of a pose, seen as one square for each unknown.
 *
 * A step `d` costs `sum(weight * (offset + d)^2)` beside a constant. At a pose where the
 * rows balance `weight * offset` the cost is least, whatever the weights are.
 */
export interface IPoseEase {
  /** The cost itself. */
  readonly cost: number;

  /** Weight of each unknown for the next step. */
  readonly weights: Float64Array;

  /** Distance of each unknown from the least of its square, radians or metres. */
  readonly offsets: Float64Array;

  /** Half the second derivative of the cost, which the slopes and the firmness read. */
  readonly bends: Float64Array;
}

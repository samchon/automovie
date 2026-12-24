/** One leg of a route. */
export interface IRouteLeg {
  /** Metres over the ground. */
  readonly length: number;

  /** The bend to the left, one over metres: four coefficients over the metres of the leg. */
  readonly bend: Float64Array;

  /** Metres gained for each metre over the ground. */
  readonly slope: number;

  /** Whether it is gone backward. */
  readonly reverse: boolean;
}

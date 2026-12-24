export interface IModelMeasure {
  readonly value: number;
  /**
   * A name of `AutoMovieModelUnit`, or base units where a step of a formula has
   * no such name. A bare literal has none and can take the other operand's unit
   * in a sum.
   */
  readonly unit?: string;
}

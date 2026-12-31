export interface IModelMeasure {
  readonly value: number;
  /**
   * A name of `AutoMovieModelUnit`, or base units where a step of a formula has
   * no such name. A bare literal has none and can take the other operand's unit
   * in a sum.
   */
  readonly unit?: string;

  /** Why the value is the nearest one and not the one asked for. */
  readonly missed?: string;

  /**
   * Outward rounding error bound (in `unit`) accumulated from arithmetic or law
   * evaluation. Omitted or 0 on bare literals and uncomputed fixed inputs.
   */
  readonly error?: number;
}

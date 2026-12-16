/** A dimensionless scalar supplied at binding time. */
export interface IAutoMovieMotionScalarInput {
  /** The input category. */
  readonly type: "scalar";

  /** Name in the binding environment. */
  readonly name: string;

  /** The scalar value for this binding. */
  readonly value: number;
}

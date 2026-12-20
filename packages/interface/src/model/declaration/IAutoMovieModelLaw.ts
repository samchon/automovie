/**
 * Request a measured relation by its published source and named inputs.
 *
 * The compiler owns coefficients, units, validity limits and evaluation.
 * Refuse an unsupported relation or an input outside its evidenced domain.
 * No expression, module path or executable reference is accepted.
 */
export interface IAutoMovieModelLaw<Dimension extends string = string> {
  /** Identifies the study, revision and particular measurement relation. */
  readonly source: string;

  /** Bind each independent quantity once. Diagnose missing or repeated roles. */
  readonly inputs: readonly IAutoMovieModelLaw.ITerm<Dimension>[];
}

export namespace IAutoMovieModelLaw {
  /** One measured variable in the published relation. */
  export interface ITerm<Dimension extends string> {
    readonly variable: string;
    readonly dimension: Dimension;
  }
}

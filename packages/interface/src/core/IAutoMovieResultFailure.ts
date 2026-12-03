/** A refusal with the premise it broke. */
export interface IAutoMovieResultFailure {
  /** Discriminator of a refusal. */
  success: false;

  /** The refused premise, with its relevant input values. */
  reason: string;
}

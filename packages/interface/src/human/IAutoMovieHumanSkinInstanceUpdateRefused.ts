/** Refused instance update that leaves the prior accepted state intact. */
export interface IAutoMovieHumanSkinInstanceUpdateRefused {
  /** Indicates the update was rejected and rolled back. */
  success: false;

  /** Explicit cause of the refusal. */
  reason: string;

  /** Unchanged pose revision preserved after refusal. */
  revision: number;
}

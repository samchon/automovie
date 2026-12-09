/** Accepted instance pose or patch update. */
export interface IAutoMovieHumanSkinInstanceUpdateSucceeded {
  /** Indicates the update was admitted and applied. */
  success: true;

  /** Monotonic pose revision after the applied update. */
  revision: number;
}

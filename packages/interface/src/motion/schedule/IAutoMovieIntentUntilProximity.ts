import type { IAutoMovieIntent } from "./IAutoMovieIntent";

/** Cut when the until law reports the requested proximity. */
export interface IAutoMovieIntentUntilProximity {
  /** Discriminator for a geometric proximity cut. */
  type: "proximity";
  /** Geometric stopping request interpreted by the production's until law. */
  proximity: IAutoMovieIntent.IProximity;
}

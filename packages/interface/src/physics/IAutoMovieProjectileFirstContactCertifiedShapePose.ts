import type { IAutoMovieProjectileFirstContactContinuousPose } from "./IAutoMovieProjectileFirstContactContinuousPose";

/** A pose path with the continuous bound that certifies departures. */
export interface IAutoMovieProjectileFirstContactCertifiedShapePose extends IAutoMovieProjectileFirstContactContinuousPose {
  /** Discriminator of a certified continuous pose. */
  type: "certified";
}

import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** A capsule the chain cannot enter, world metres. */
export interface IAutoMovieSecondaryChainCapsule {
  /** The discriminator. */
  type: "capsule";

  /** One end of the capsule's axis. */
  from: IAutoMovieVector3;

  /** The other end of its axis. */
  to: IAutoMovieVector3;

  /** Its radius about the axis. */
  radius: number;
}

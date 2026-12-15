import type { AutoMovieHumanoidRegion } from "../../../../skeleton/AutoMovieHumanoidRegion";

/** A bearer's hand on a region of the borne body. */
export interface IAutoMovieMotionHumanBearingBorneGrip {
  /** The variant's tag. */
  type: "borne";

  /** The borne region the hand holds. */
  region: AutoMovieHumanoidRegion;
}

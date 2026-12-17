import type { IAutoMovieMotionHumanPrecisionDeck } from "../../human/templates/interaction/IAutoMovieMotionHumanPrecisionDeck";
import type { IAutoMovieMotionHumanProp } from "../../human/templates/interaction/IAutoMovieMotionHumanProp";

/** Publish `cross:<body>:<mouth>` when a whole body has passed a mouth. */
export interface IAutoMovieMotionRigidWatchCrossing {
  /** A body through a mouth. */
  readonly type: "crossing";

  /** The bodies watched. */
  readonly bodies: readonly string[];

  /** The mouths: pockets at bed height, or props with a `mouth` aperture. */
  readonly mouths: readonly (
    | IAutoMovieMotionHumanPrecisionDeck.IPocket
    | IAutoMovieMotionHumanProp
  )[];
}

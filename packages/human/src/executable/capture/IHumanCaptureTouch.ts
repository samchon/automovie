import type {
  IAutoMovieDirections,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import type { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";

/** One place of a body that lies on another place of the same body. */
export interface IHumanCaptureTouch {
  /** The site that is touched. Its axes are those of `hold`. */
  readonly on: keyof typeof AutoMovieHumanRigIds.SITES;

  /** The site that lies on it, face to face. */
  readonly by: keyof typeof AutoMovieHumanRigIds.SITES;

  /** What it may do there. An absent direction is held at 0. */
  readonly hold: IAutoMovieDirections;

  /** Joints that stand already before the touch, in clinical degrees. Every other one hangs at rest. */
  readonly from: readonly IAutoMovieStagingValue[];
}

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmTrajectory,
} from "@automovie/interface";

import type { prepareSitHandSpans } from "../../seated-placement/prepareSitHandSpans";

/**
 * An admitted seated arm path: whether it hangs and each arm's played trajectory.
 */
export interface IPath {
  ordinal: number | undefined;
  scheduled?: Extract<ReturnType<typeof prepareSitHandSpans>, { success: true }>;
  hanging: boolean;
  arms: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmTrajectory.Played>
  >;
}

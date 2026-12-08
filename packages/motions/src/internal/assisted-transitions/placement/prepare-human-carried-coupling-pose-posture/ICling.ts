import type { AutoMovieEngineKinematics } from "@automovie/engine";

import type {
  prepareHumanHandGoal,
} from "../../../hand-kinematics/prepareHumanHandGoal";

/**
 * A clinging hand of one carried plan: the bearer's region it holds and its
 * prepared palm geometry.
 */
export interface ICling {
  role: string;
  onSecond: boolean;
  surface: {
    index: number;
    read: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal
    >;
  } | undefined;
  left: boolean;
  palm: ReturnType<typeof prepareHumanHandGoal>;
}

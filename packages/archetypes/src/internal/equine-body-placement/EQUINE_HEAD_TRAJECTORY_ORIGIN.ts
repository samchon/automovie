import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { ZERO } from "../world-axes/ZERO";

/** The model's own frame, in which the head trajectory's obstacles are placed. */
export const EQUINE_HEAD_TRAJECTORY_ORIGIN: IAutoMovieRigidTransform = {
  position: ZERO,
  rotation: AutoMovieEngineQuaternion.identity(),
};

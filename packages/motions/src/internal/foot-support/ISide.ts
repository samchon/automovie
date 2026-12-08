import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { GroundClearance } from "./GroundClearance";

/**
 * One foot's readers on displayed bones.
 */
export interface ISide {
  sockets: (
    bones: IAutoMovieResolvedBones,
  ) => IAutoMovieMotionHumanFoot.ISocket[];
  base: (
    bones: IAutoMovieResolvedBones,
    clearance?: GroundClearance,
  ) => IAutoMovieVector3[];
}

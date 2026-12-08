import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanGroupSite } from "./IHumanGroupSite";

/** A group contact endpoint resolved to its member's surface region. */
export interface IHumanGroupEndpoint
  extends IAutoMovieMotionHumanPerformance.IGroupContactEndpoint {
  /** Bone carrying the region's surface point. */
  bone: AutoMovieHumanoidBone;

  /** The surface point in that bone's frame. */
  local: IAutoMovieVector3;

  /** Read the site from a member's resolved bones. */
  point: (bones: IAutoMovieResolvedBones) => IHumanGroupSite;
}

import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";

/**
 * A neutral socket carried by a displayed ancestor of its bone.
 *
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export interface IAutoMovieMotionFrameTargetRestSite {
  type: "place";
  name: "restSite";
  entity?: string;
  site: string;
  carrier: AutoMovieHumanoidBone;
}

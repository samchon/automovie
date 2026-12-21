import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";

/** A neutral socket carried by a displayed ancestor of its bone. */
export interface IAutoMovieMotionFrameTargetRestSite {
  type: "place";
  name: "restSite";
  entity?: string;
  site: string;
  carrier: AutoMovieHumanoidBone;
}

import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";
import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieHumanoidRegion } from "../../skeleton/AutoMovieHumanoidRegion";

/**
 * Flat palm on a hull section with fingertips meeting the local midline.
 *
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export interface IAutoMovieMotionFrameTargetPalmSection {
  type: "place";
  name: "palmSection";
  entity?: string;
  side: AutoMovieHumanSide;
  bone: AutoMovieHumanoidBone;
  region: AutoMovieHumanoidRegion;
  /** Distance from the midline toward this side, in hand breadths.
   * @minimum 0
   */
  lateral: number;
  /** Which extreme of the bone's local Z axis receives the palm. */
  face: "front" | "back";
}

import type { IAutoMoviePoseKeypointPlay } from "../scene/IAutoMoviePoseKeypointPlay";

/**
 * One output frame of the pose-keypoint sidecar: every play that the picture
 * mixes, with the projected joints of its bodies.
 *
 * Unlike the caption sidecar, which stores run-length spans because a caption
 * holds for a whole shot, the pose sidecar stores every frame, because poses
 * change every frame.
 */
export interface IAutoMoviePoseKeypointFrame {
  /**
   * Output frame index, from 0, on the sidecar's `fps` clock.
   *
   * @minimum 0
   * @multipleOf 1
   */
  frame: number;

  /**
   * The plays from the bottom of the picture to the top: one in a shot, two in
   * a transition, more where layers lie over the edit, and none in a gap. A frame
   * that could not be read has none either and is named among the misses.
   */
  plays: IAutoMoviePoseKeypointPlay[];
}

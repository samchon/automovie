import type { IAutoMoviePoseKeypointActor } from "../scene/IAutoMoviePoseKeypointActor";

/**
 * One output frame of the pose-keypoint sidecar: the dominant beat and every
 * performing actor's projected joints.
 *
 * Unlike the caption sidecar, which stores run-length spans because a caption
 * holds for a whole shot, the pose sidecar stores every frame, because poses
 * change every frame.
 *
 * @todo Waits for the engine to read every joint and named frame of any rig.
 *   Then their projected positions replace the human keypoints here.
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
   * Beat of the dominant shot, live on ties. Use the shot id without its
   * `shot:` prefix, or the shot id itself when it has none. A gap has a null
   * beat and an empty actor list.
   */
  beat: string | null;

  /** Every resolvable performing actor's keypoints on this frame, possibly none. */
  actors: IAutoMoviePoseKeypointActor[];
}

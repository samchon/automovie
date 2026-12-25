import type { IAutoMoviePoseKeypoint } from "../../cinematics/IAutoMoviePoseKeypoint";

/**
 * The projected joints of one body in one output frame of the
 * pose-keypoint sidecar.
 *
 * `planPoseKeypointSidecar` writes one record for each body that is present and
 * has joints, in the order of the scene. A pose-conditioned generator reads
 * `keypoints` as the body's joints on screen and `atmosphere`, when present, as
 * how visible the body is through the scene's fog.
 */
export interface IAutoMoviePoseKeypointActor {
  /** Id of the body in the scene. */
  node: string;

  /**
   * The body's joints projected to the frame, in the order of its rig, with
   * off-frame joints flagged rather than clamped.
   */
  keypoints: IAutoMoviePoseKeypoint[];

  /**
   * Fraction of the body's own color that survives the scene's fog at the
   * camera depth of the body's world root: 1 at the lens, falling toward 0
   * with distance, from `sceneFogTransmittance` over the scene's fog.
   *
   * Screen coordinates alone do not say whether the subject standing there is
   * fully visible or barely separable from the haze, so a pose-conditioned host
   * reads this to know. Present only when the scene declares fog.
   */
  atmosphere?: number;
}

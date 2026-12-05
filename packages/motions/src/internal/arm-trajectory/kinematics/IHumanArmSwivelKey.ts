import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * An arm's pose at a frame as its two-bone fit reads it: the wrist and the hand
 * in the arm's parent frame, the elbow's swivel about the shoulder-to-wrist line
 * and the elbow's flexion (Tolani, Goswami and Badler 2000, section 3.2).
 */
export interface IHumanArmSwivelKey {
  /** The wrist in the arm's parent frame, metres. */
  wrist: IAutoMovieVector3;

  /** The hand's rotation in the arm's parent frame. */
  hand: IAutoMovieQuaternion;

  /** The elbow's swivel about the shoulder-to-wrist line, degrees. */
  swivel: number;

  /** The elbow's clinical flexion, degrees. */
  flexion: number;
}

import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** One targeted joint close-up entry in `HUMAN_CAPTURE_CLOSEUPS`. */
export interface IHumanCaptureCloseupEntry {
  readonly name: string;
  /** Index into `HUMAN_CAPTURE_POSE_MATRIX`. */
  readonly poseIndex: number;
  /** World-space camera eye position (metres, after figure Y-rotation to face +Z). */
  readonly eye: AutoMovieVector3Tuple;
  /** World-space camera look-at target (metres). */
  readonly target: AutoMovieVector3Tuple;
}

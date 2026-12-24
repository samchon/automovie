import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";

/**
 * One joint of any rig numerically projected into the delivered frame, with a
 * top-left origin after any crop. Inside the frame, `x` and `y` lie in `[0, 1]`;
 * a host scales them to its raster. The place is computed from the pose and is
 * not observed pixel evidence.
 *
 * Projection never clamps coordinates. Behind-camera and off-frame joints
 * remain with `inFrame: false` under valid camera premises, and zero view depth
 * can yield Infinity or NaN coordinates. The flag tests clip-depth and rectangle membership, not
 * occlusion by other geometry.
 *
 * @todo Waits for the engine to read named frames that a rig declares. Then
 *   those frames replace the fixed places of a body here.
 */
export interface IAutoMoviePoseKeypoint {
  /** Path of the joint in its rig, with its names joined by `/`. */
  joint: string;

  /** The human bone of that name. Left out for every other joint. */
  bone?: AutoMovieHumanoidBone;

  /** Normalized horizontal position, `0` at the left edge, `1` at the right. */
  x: number;

  /** Normalized vertical position, `0` at the top edge, `1` at the bottom. */
  y: number;

  /**
   * Whether the joint's view depth lies within the camera's near and far clip
   * distances and its projection lies within the frame rectangle.
   */
  inFrame: boolean;
}

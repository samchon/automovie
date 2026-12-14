import type {
  AutoMovieSkinJoint,
  IAutoMovieQuaternion,
  IAutoMovieSkinRollHelper,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IBoundJoint {
  /** Joint name in the skin palette. */
  joint: AutoMovieSkinJoint;

  /** Humanoid bone index, or `-1` when this entry is a roll helper. */
  bone: number;

  /** Parent humanoid bone index for a roll helper; `-1` for a humanoid bone. */
  parentBone: number;

  /** Source humanoid bone index for a roll helper; `-1` for a humanoid bone. */
  sourceBone: number;

  /** Roll helper specification when `bone === -1`; `null` otherwise. */
  helper: IAutoMovieSkinRollHelper | null;

  /** Source bone's rest local rotation when `helper !== null`; `null` otherwise. */
  sourceRestLocal: IAutoMovieQuaternion | null;

  /**
   * Rest world position and inverse rest world rotation; `null` where a
   * referenced humanoid bone is absent from the rest bones.
   */
  rest: { position: IAutoMovieVector3; inverse: IAutoMovieQuaternion } | null;
}

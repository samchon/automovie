import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITwoBoneProps } from "./ITwoBoneProps";

/** One fixed two-bone source with its rotation inverses. */
export interface ITwoBoneSource {
  /** Frame owner, whose world rotations are read late. */
  frames: Pick<ITwoBoneProps, "upper" | "lower" | "end">;

  /** Root point, in world metres. */
  root: IAutoMovieVector3;

  /** Root-to-mid segment length, in metres. */
  l1: number;

  /** Mid-to-end segment length, in metres. */
  l2: number;

  /** Inverse of the upper bone's world rotation. */
  upperInverse: IAutoMovieQuaternion;

  /** Inverse of the lower bone's world rotation. */
  lowerInverse: IAutoMovieQuaternion;

  /** Aim from the source upper direction. */
  aimUpper: (to: IAutoMovieVector3) => IAutoMovieQuaternion;

  /** Aim from the lower bone's fore direction. */
  aimLower: (to: IAutoMovieVector3) => IAutoMovieQuaternion;
}

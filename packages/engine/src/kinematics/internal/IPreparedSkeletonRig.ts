import type { AutoMovieHumanoidBone, IAutoMovieJointAxes } from "@automovie/interface";

import type { IPreparedJointConvention } from "./IPreparedJointConvention";
import type { composePoseFrames } from "./composePoseFrames";

/*
 * A rig's static forward-kinematics data, copied from the skeleton once: later
 * edits of the source do not change it.
 */
export interface IPreparedSkeletonRig {
  /*
   * The rooted bones as numeric rows, in depth-first pre-order.
   */
  readonly tables: composePoseFrames.ITables;

  /*
   * Each bone's row by its fixed index, -1 for a bone the rig does not reach.
   */
  readonly rows: Int32Array;

  /*
   * Each bone's clinical convention by its fixed index, undefined for a bone
   * without axes or rest frame of its own.
   */
  readonly conventions: readonly (IPreparedJointConvention | undefined)[];

  /*
   * The convention of a bone without one of its own.
   */
  readonly fallback: IPreparedJointConvention;

  /*
   * The raw axes of the conventions.
   */
  readonly axes: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
  >;
}

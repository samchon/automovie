import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
} from "@automovie/interface";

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
   * Each row's bone, by its fixed index.
   */
  readonly bones: Int32Array;

  /*
   * Each bone's readers by its fixed index.
   */
  readonly joints: readonly IPreparedSkeletonRig.IJoint[];

  /*
   * The readers of a bone without a fixed index.
   */
  readonly unnamed: IPreparedSkeletonRig.IJoint;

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

/*
 * The readers a rig prepares of its bones.
 */
export namespace IPreparedSkeletonRig {
  /*
   * One bone of the rig, its convention and its row fixed.
   */
  export interface IJoint {
    /*
     * The bone's row, -1 for a bone the rig does not reach.
     */
    readonly row: number;

    /*
     * The check of its clinical coordinates against its affine frames.
     */
    readonly check: (
      flexion: number | null,
      abduction: number | null,
      twist: number | null,
    ) => void;

    /*
     * The articulation of its clinical coordinates.
     */
    readonly admit: (
      flexion: number | null,
      abduction: number | null,
      twist: number | null,
    ) => IAutoMovieQuaternion;

    /*
     * The write of its articulation among each row's.
     */
    readonly write: (
      rows: Float64Array,
      articulation: IAutoMovieQuaternion,
    ) => void;
  }
}

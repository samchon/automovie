import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
} from "@automovie/interface";

import type { AutoMovieGeometryKinematicsOperations } from "../../../operations/AutoMovieGeometryKinematicsOperations";

/** Snapshot the static rig independently of later skeleton edits. */
export interface IPreparedSkeletonRig {
  /**
   * The rooted bones as numeric rows, in depth-first pre-order.
   */
  readonly tables: IPoseFrameTables;

  /**
   * Each bone's row by its fixed index, -1 for a bone the rig does not reach.
   */
  readonly rows: Int32Array;

  /**
   * Each row's bone, by its fixed index.
   */
  readonly bones: Int32Array;

  /**
   * Each bone's readers by its fixed index.
   */
  readonly joints: readonly IPreparedRigJoint[];

  /**
   * The readers of a bone without a fixed index.
   */
  readonly unnamed: IPreparedRigJoint;

  /**
   * Each bone's clinical convention by its fixed index, undefined for a bone
   * without axes or rest frame of its own.
   */
  readonly conventions: readonly (IPreparedJointConvention | undefined)[];

  /**
   * The convention of a bone without one of its own.
   */
  readonly fallback: IPreparedJointConvention;

  /**
   * The raw axes of the conventions.
   */
  readonly axes: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
  >;
}

type IPoseFrameTables = AutoMovieGeometryKinematicsOperations.IPoseFrameTables;

type IPreparedRigJoint = AutoMovieGeometryKinematicsOperations.IPreparedRigJoint;

type IPreparedJointConvention = AutoMovieGeometryKinematicsOperations.IPreparedJointConvention;

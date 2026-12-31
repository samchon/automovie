import type { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** The rig of a model that follows the rig which a staging moves. */
export interface IDrawnRig {
  /** The rig of the model. */
  readonly poser: AutoMovieGeometryRigPoseOperations.IRigPoser;

  /** Where the root of the staged rig stands in the frame of the model at rest. */
  readonly root: IAutoMovieRigidTransform;

  /** The staged rig with all of its links where the model rests, in the frame of the model. */
  readonly rest: AutoMovieGeometryRigPoseOperations.IPosedRig;

  /** Number of the staged link that carries each link of the model. */
  readonly carriers: Int32Array;

  /**
   * Pose the rig of the model by the values of the staged one, with the root where the model
   * rests. Equal values give equal bits, wherever the body is in the world.
   */
  readonly pose: (
    values: Float64Array,
  ) => AutoMovieGeometryRigPoseOperations.IPosedRig;

  /**
   * List the numbers of the staged coordinates that can change what is read of the rig of the
   * model as `pose` gives it, rising. While these keep their bits, so does all that is read,
   * whatever the others do. Some of them may change nothing.
   */
  readonly movers: (
    read: AutoMovieGeometryRigPoseOperations.IRigDependency,
  ) => readonly number[];

  /** Pose it by frames that were read already. Its frames are then in the axes of those. */
  readonly follow: (
    posed: AutoMovieGeometryRigPoseOperations.IPosedRig,
  ) => AutoMovieGeometryRigPoseOperations.IPosedRig;
}

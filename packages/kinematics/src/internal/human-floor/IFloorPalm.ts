import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** A palm at its place on the floor and the trunk that brings the shoulder within its reach. */
export interface IFloorPalm {
  readonly limb: AutoMovieHumanLimb;

  /** The planted hand. */
  readonly goal: IAutoMovieHumanLimbGoal;

  /** The rest with the fitted arm, before the trunk leans. */
  readonly joints: readonly IAutoMovieJointPose[];

  /** The share of the trunk's sideways range that the landing may use. */
  readonly reach: number;

  /** The share that the rest keeps. */
  readonly settled: number;

  /** Lean the trunk over the palm by a share of its sideways range. */
  lean(
    joints: readonly IAutoMovieJointPose[],
    share: number,
  ): readonly IAutoMovieJointPose[];

  /** Fit the arm to the palm, or return undefined where its reach or a joint range refuses. */
  fit(
    root: IAutoMovieRigidTransform,
    joints: readonly IAutoMovieJointPose[],
  ): readonly IAutoMovieJointPose[] | undefined;
}

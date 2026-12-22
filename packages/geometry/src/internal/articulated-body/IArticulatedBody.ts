import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A skeleton whose pose is a reference plus a change.
 *
 * The change is scaled: one unit of a variable is half its joint's range over
 * the square root of the share of body mass that it carries. Half the squared
 * length of the change is thus the cost of leaving the reference.
 */
export interface IArticulatedBody {
  /** Variables of one pose: root translation, root rotation, then the joints. */
  readonly count: number;
  /** Every bone, parents first: the order of a pose's `world`. */
  readonly bones: readonly AutoMovieHumanoidBone[];
  /** Metres or degrees of one unit of each variable. */
  readonly scales: Float64Array;
  /** The joint and axis each variable turns, null for the root. */
  readonly variables: readonly {
    readonly bone: AutoMovieHumanoidBone | null;
    readonly axis: 0 | 1 | 2;
  }[];
  /**
   * The first of every three variables that form a rotation vector: the root's
   * and those of a joint limited by swing and twist. Every other variable adds
   * to its clinical angle.
   */
  readonly turns: readonly number[];
  /** The limits of one pose, each at or below zero where it holds, in degrees. */
  readonly ranges: readonly {
    readonly bone: AutoMovieHumanoidBone;
    readonly axis: "flexion" | "abduction" | "twist" | "swing";
    readonly side: "least" | "most";
  }[];
  open(): IArticulatedBody.IPose;
}

/** Companion types of {@link IArticulatedBody}. */
export namespace IArticulatedBody {
  /** One pose. Its buffers are reused by every move. */
  export interface IPose {
    /** World place then rotation of every bone shown, seven numbers each. */
    readonly world: Float64Array;
    /** Set the reference that a zero change shows. */
    refer(root: IAutoMovieRigidTransform, joints: readonly IAutoMovieJointPose[]): void;
    /** Write the change that takes the reference to another pose. */
    toward(root: IAutoMovieRigidTransform, joints: readonly IAutoMovieJointPose[], change: Float64Array): void;
    /** Show the reference changed by `count` variables of `change` from `from`. */
    move(change: Float64Array, from: number): void;
    /** World place of a point of a bone. */
    point(bone: AutoMovieHumanoidBone, local: IAutoMovieVector3): IAutoMovieVector3;
    /** World frame of a bone. */
    frame(bone: AutoMovieHumanoidBone): IAutoMovieRigidTransform;
    /** World centre of mass. */
    centre(): IAutoMovieVector3;
    /**
     * Add to a row the slope of `scale * dot(along, point)` over the variables,
     * the point fixed to a bone.
     */
    pointSlope(bone: AutoMovieHumanoidBone, point: IAutoMovieVector3,
      along: IAutoMovieVector3, scale: number, row: Float64Array, at: number): void;
    /** Add to a row the slope of a bone's turn about a world axis, `scale` per degree. */
    turnSlope(bone: AutoMovieHumanoidBone, about: IAutoMovieVector3,
      scale: number, row: Float64Array, at: number): void;
    /** Add to a row the slope of `scale * dot(along, centre of mass)`. */
    centreSlope(along: IAutoMovieVector3, scale: number, row: Float64Array, at: number): void;
    /**
     * Add to a square matrix of `stride` columns the second derivative of
     * `scale * dot(force, point)`, the point fixed to a bone. The turns of one
     * ball joint among themselves are exact where the joint is unchanged.
     */
    pointBend(bone: AutoMovieHumanoidBone, point: IAutoMovieVector3, force: IAutoMovieVector3,
      scale: number, matrix: Float64Array, at: number, stride: number): void;
    /**
     * The same of a bone's turn about a world axis, `scale` per degree, read as a
     * rotation vector from where the bone is.
     */
    turnBend(bone: AutoMovieHumanoidBone, about: IAutoMovieVector3,
      scale: number, matrix: Float64Array, at: number, stride: number): void;
    /** The same of `scale * dot(force, centre of mass)`. */
    centreBend(force: IAutoMovieVector3, scale: number, matrix: Float64Array, at: number, stride: number): void;
    /** Write each range's excess over its limit, `scale` per degree. */
    range(scale: number, values: Float64Array, at: number): void;
    /** Write each range's slope, one row of `stride` after another. */
    rangeSlope(scale: number, rows: Float64Array, at: number, stride: number): void;
    /** The clinical pose shown. */
    joints(): IAutoMovieJointPose[];
    root(): IAutoMovieRigidTransform;
  }
}

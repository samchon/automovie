import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A body or a prop whose variables a group solve moves.
 *
 * It answers what TrajOpt asks of a `tesseract::kinematics::JointGroup`: the
 * joint limits, the forward kinematics and the Jacobian. Angles are radians and
 * places metres, so that one trust box suits every variable.
 */
export interface IMotionGroupMember {
  /** Each variable's least value (`getLimits().joint_limits`). */
  readonly low: readonly number[];

  /** Each variable's greatest value. */
  readonly high: readonly number[];

  /** Ranges that bound several variables together; none when absent. */
  readonly ranges?: readonly IMotionGroupMember.IRange[];

  /** Place the member at its variables' values (`calcFwdKin`). */
  place(values: readonly number[]): IMotionGroupMember.IPlacement;
}

/** What a placed {@link IMotionGroupMember} answers. */
export namespace IMotionGroupMember {
  /** A range over several variables, such as a shoulder's cone. */
  export interface IRange {
    /** The address a violation of it names. */
    readonly path: string;

    /** The variables it reads. */
    readonly reads: readonly number[];

    /** How far the member's values lie past it; 0 inside. */
    overshoot(values: readonly number[]): number;
  }

  /** The member at one set of values. */
  export interface IPlacement {
    /** A link's world frame. */
    frame(link: string): IAutoMovieRigidTransform;

    /**
     * How each variable moves a link (`calcJacobian`), in the variables' order;
     * null where a variable does not move it.
     */
    twists(link: string): readonly (ITwist | null)[];
  }

  /** The world velocity a variable gives a rigid link, per its unit. */
  export interface ITwist {
    /** The angular velocity, radians. */
    readonly angular: IAutoMovieVector3;

    /** The velocity of the link's material at the world origin, metres. */
    readonly linear: IAutoMovieVector3;
  }
}

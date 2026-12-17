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

  /** Place the member at its variables' values (`calcFwdKin`). */
  place(values: readonly number[]): IMotionGroupMember.IPlacement;
}

/** What a placed {@link IMotionGroupMember} answers. */
export namespace IMotionGroupMember {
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

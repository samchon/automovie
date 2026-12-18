import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionGroupMember } from "./IMotionGroupMember";

/**
 * One cost or constraint of a group solve over a span of its steps, both ends
 * inclusive.
 */
export type IMotionGroupTerm =
  | IMotionGroupTerm.IPose
  | IMotionGroupTerm.IClear
  | IMotionGroupTerm.IPoints
  | IMotionGroupTerm.IBound
  | IMotionGroupTerm.IPrefer;

/** The kinds of {@link IMotionGroupTerm}. */
export namespace IMotionGroupTerm {
  /** What every term states. */
  export interface IBase {
    /** The address of the operand that states it. */
    readonly path: string;

    /** The first step it holds at. */
    readonly first: number;

    /** The last step it holds at. */
    readonly last: number;
  }

  /**
   * A link's frame meets another link's, or a given one.
   *
   * TrajOpt's `DynamicCartPoseTermInfo`, and `CartPoseTermInfo` for a given
   * target. The error is the source's frame seen from the target: three metres,
   * then the rotation vector's three radians.
   */
  export interface IPose extends IBase {
    /** Discriminator. */
    readonly type: "pose";

    /** Whether the frames must meet or only should. */
    readonly role: "constraint" | "cost";

    /** The frame that meets the target. */
    readonly source: ILink;

    /** The frame it meets. */
    readonly target: ILink | IGiven;

    /** Each error's weight (`pos_coeffs`, `rot_coeffs`); 0 frees the axis. */
    readonly weights: readonly number[];

    /** Each error's least admitted value (`lower_tolerance`); 0 when absent. */
    readonly lower?: readonly number[];

    /** Each error's greatest admitted value (`upper_tolerance`); 0 when absent. */
    readonly upper?: readonly number[];
  }

  /** A frame fixed in a member's link. */
  export interface ILink {
    /** Discriminator. */
    readonly type: "link";

    /** The member, by its index in the group. */
    readonly member: number;

    /** The link. */
    readonly link: string;

    /** The frame in the link's (`source_frame_offset`). */
    readonly offset: IAutoMovieRigidTransform;
  }

  /** A frame the solve does not move. */
  export interface IGiven {
    /** Discriminator. */
    readonly type: "given";

    /** The world frame at a step. */
    at(step: number): IAutoMovieRigidTransform;
  }

  /** Shapes keep a margin. TrajOpt's `CollisionTermInfo`, checked at each step. */
  export interface IClear extends IBase {
    /** Discriminator. */
    readonly type: "clear";

    /** The least distance, metres. */
    readonly margin: number;

    /**
     * The closest points of every pair of shapes it keeps apart, with the group
     * placed at a step.
     */
    closest(
      placements: readonly IMotionGroupMember.IPlacement[],
      step: number,
    ): readonly IContact[];
  }

  /** The closest points of two shapes (`ContactResult`). */
  export interface IContact {
    /** The signed distance, metres; negative inside. */
    readonly distance: number;

    /** The unit normal from the first shape to the second. */
    readonly normal: IAutoMovieVector3;

    /** Both closest points; null for a shape that the solve does not move. */
    readonly points: readonly [IContactPoint | null, IContactPoint | null];
  }

  /**
   * Weighted sums of link origins meet given places. One entry holds a link at a
   * point, two hold it at an offset from another, and a mesh's Laplacian row
   * holds it among its neighbours.
   */
  export interface IPoints extends IBase {
    /** Discriminator. */
    readonly type: "points";

    /** Whether the sums must meet their targets or only should. */
    readonly role: "constraint" | "cost";

    /** Each squared error's weight, for a cost. */
    readonly weight: number;

    /** The sums. */
    readonly rows: readonly IPointRow[];
  }

  /** One weighted sum of link origins and the place it meets. */
  export interface IPointRow {
    /** The weighted origins. */
    readonly entries: readonly {
      readonly member: number;
      readonly link: string;
      readonly weight: number;
    }[];

    /** The sum's target, metres along the world axes. */
    readonly target: IAutoMovieVector3;
  }

  /** A closest point on a member's link. */
  export interface IContactPoint {
    /** The member, by its index in the group. */
    readonly member: number;

    /** The link the shape is fixed to. */
    readonly link: string;

    /** The point, world metres. */
    readonly point: IAutoMovieVector3;
  }

  /**
   * Variables, their rates or their accelerations stay within bounds. TrajOpt's
   * `JointPosTermInfo`, `JointVelTermInfo` and `JointAccTermInfo`.
   */
  export interface IBound extends IBase {
    /** Discriminator. */
    readonly type: "bound";

    /** What is bounded: the value, its rate or its acceleration by seconds. */
    readonly quantity: "value" | "rate" | "acceleration";

    /** The member, by its index in the group. */
    readonly member: number;

    /** The bounded variables; equal bounds are a target. */
    readonly bounds: readonly {
      readonly variable: number;
      readonly lower: number;
      readonly upper: number;
    }[];
  }

  /**
   * Variables, their rates or their accelerations prefer a target by squares.
   * TrajOpt's `JointPosEqCost`, `JointVelEqCost` and `JointAccEqCost`.
   */
  export interface IPrefer extends IBase {
    /** Discriminator. */
    readonly type: "prefer";

    /** What is preferred. */
    readonly quantity: "value" | "rate" | "acceleration";

    /** The member, by its index in the group. */
    readonly member: number;

    /** The preferences. */
    readonly targets: readonly {
      readonly variable: number;
      readonly target: number;
      readonly weight: number;
    }[];
  }
}

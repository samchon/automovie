import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { AutoMovieGripKind } from "../../../model/AutoMovieGripKind";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanGraspUse } from "../../human/hand/IAutoMovieMotionHumanGraspUse";
import type { IAutoMovieMotionPropLaunch } from "./IAutoMovieMotionPropLaunch";

/**
 * A planned hand attachment to a prop beginning at a share of the action's
 * duration. Optional finger joint angles preserve the grip when performance
 * evaluation carries the prop.
 *
 * @todo Waits for the engine to derive a contact from two shapes and their
 *   materials. Then the contact's shape and its free directions replace this
 *   type.
 */
export interface IAutoMovieMotionPropHold {
  /** The holding hand. */
  side: AutoMovieHumanSide;

  /** The prop's subject. */
  prop: string;

  /** Share of this action from which the prop is held. */
  start: number;

  /** The prop affordance the closing hand took, when the grasp named one. */
  site?: string;

  /** The grip kind used at the attachment, when declared. */
  grip?: AutoMovieGripKind;

  /** Whether the acquired grip permits rotation about the named site's axis. */
  axialRoll?: boolean;

  /** The staged interception this grip requires. Absent for ordinary holds. */
  capture?: IAutoMovieMotionPropHold.ICapture;

  /** The holding fingers' clinical angles, kept while carried. */
  fingers?: Readonly<
    Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>>
  >;

  /**
   * The use the grip was chosen for (`pickUp`'s `use`); absent when it was
   * chosen for its reach alone.
   */
  use?: IAutoMovieMotionHumanGraspUse.IUse;
}

/** Records consumed by placed holds and launched prop playback. */
export namespace IAutoMovieMotionPropHold {
  /** How a staged bare hand receives a sphere. */
  export type Reception = "palms";

  /** The planned interception whose launch becomes this grip. */
  export interface ICapture {
    /** Launch identity in its placed action's publish list. */
    launch: IAutoMovieMotionPropLaunch;

    /**
     * The spherical grip on a compound prop, in its local frame. Only the
     * hand meets this sphere. The launch keeps its own flight geometry.
     */
    gripSphere?: IAutoMovieMotionPropLaunch.ISphere;

    /** Exact film second when the placed launch pins the reception time. */
    at?: number;

    /**
     * First film second of this bare hand's fitted spherical reception. The
     * receiving hand and fingers belong to that grip through closure and must
     * physically meet the sphere at closure.
     */
    handContactStart?: number;

    /**
     * How the hand must meet the sphere. `palms` fits the
     * palm material tangent to the sphere, facing its centre, with no hand part
     * inside it. Absent, the hand only has to reach the sphere's surface.
     */
    reception?: IAutoMovieMotionPropHold.Reception;

    /**
     * Check the displayed world frame at grip closure against the planned
     * interception.
     */
    matches(frame: IAutoMovieRigidTransform): boolean;
  }
}

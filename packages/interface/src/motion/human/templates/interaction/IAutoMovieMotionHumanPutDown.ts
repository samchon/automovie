import type { IAutoMovieQuaternion } from "../../../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieRigidTransform } from "../../../../geometry/primitive/IAutoMovieRigidTransform";
import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { AutoMovieHumanoidBone } from "../../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanPutDownPlacement } from "./IAutoMovieMotionHumanPutDownPlacement";
import type { IAutoMovieMotionHumanPutDownSavedBone } from "./IAutoMovieMotionHumanPutDownSavedBone";
import type { IAutoMovieMotionHumanPutDownSavedSocket } from "./IAutoMovieMotionHumanPutDownSavedSocket";
import type { IAutoMovieMotionHumanPutDownSavedWorld } from "./IAutoMovieMotionHumanPutDownSavedWorld";

/**
 * Set down a held prop while preserving the grip until placement.
 *
 * Give a world point with `to` to place the prop's origin within 10 mm of the
 * mark, including when the heading is free. The hand moves to the frame that
 * maintains its rigid offset to the prop. Where the standing or seated arm does
 * not reach the placement, the body stoops, squats or leans toward it, turns
 * toward it, or takes one adjustment step, and returns as the hand withdraws.
 * If that grip and arm reach the placement from none of these, the action
 * refuses.
 *
 * Use `on` to wear the prop on a performer bone or `onto` to mount it on a
 * named receiver. These attachments begin at `placed`. A socket mount can
 * follow the receiver's articulation.
 *
 * The default carry approaches the mark from above in its last 0.05 m and
 * withdraws upward after release. These setbacks are provisional. The grip ends
 * at `placed` and the fingers finish opening 0.2 s later at `release`.
 */
export namespace IAutoMovieMotionHumanPutDown {
  /** Parameters. */
  export type IParams =
    | IAutoMovieMotionHumanPutDownPlacement
    | IAutoMovieMotionHumanPutDownSavedWorld
    | IAutoMovieMotionHumanPutDownSavedBone
    | IAutoMovieMotionHumanPutDownSavedSocket;

  /** The onto object of {@link IParams}. */
  export interface IParamsOnto {
    /** Scene subject id of the receiving support prop. */
    prop: string;
    /** Affordance id on that prop where the held object is placed. */
    point: string;
    /**
     * Affordance id of the HELD prop's own socket placed on the receiving
     * prop's point; omission mounts the held prop by its origin.
     */
    via?: string;
  }

  /** The on object of {@link IParams}. */
  export interface IParamsOn {
    /** The bone. */
    bone: AutoMovieHumanoidBone;

    /** The prop's frame in the bone's posed frame, metres. */
    offset: IAutoMovieRigidTransform;
  }

  /** The fields every put-down placement shares. */
  export interface IPlacementOptions {
    /** The held prop's subject id. */
    prop: string;

    /**
     * Rest heading about world +Y in degrees. When absent, the planner tries
     * headings around the currently held orientation to find a reachable fit.
     */
    yaw?: number;

    /**
     * Optional resting attitude for a world-point placement, as a unit
     * quaternion. A supplied `yaw` keeps the quaternion as the fitting target.
     * When `yaw` is absent, the target may turn about +Y to fit the arm. The
     * task checks the origin and a point along the prop's up axis.
     */
    rotation?: IAutoMovieQuaternion;

    /** The holding hand; the performer's dominant hand when absent. */
    hand?: AutoMovieHumanSide;
  }
}

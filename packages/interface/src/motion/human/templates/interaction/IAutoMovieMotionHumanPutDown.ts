import type { IAutoMovieQuaternion } from "../../../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieRigidTransform } from "../../../../geometry/primitive/IAutoMovieRigidTransform";
import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { AutoMovieHumanoidBone } from "../../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanPutDownPlacement } from "./IAutoMovieMotionHumanPutDownPlacement";
import type { IAutoMovieMotionHumanPutDownSavedBone } from "./IAutoMovieMotionHumanPutDownSavedBone";
import type { IAutoMovieMotionHumanPutDownSavedSocket } from "./IAutoMovieMotionHumanPutDownSavedSocket";
import type { IAutoMovieMotionHumanPutDownSavedWorld } from "./IAutoMovieMotionHumanPutDownSavedWorld";

/**
 * Set down a held prop and let it go.
 *
 * Give a world point with `to` to lay the prop's origin there. Use `on` to wear
 * the prop on a performer bone or `onto` to mount it on a named receiver, which
 * it then follows.
 *
 * The grip ends at `placed`, and the fingers have opened by `release`. The rest
 * of the body helps when the arm alone does not reach.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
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
     * quaternion. A supplied `yaw` keeps the quaternion as it is. When `yaw` is
     * absent, the prop may turn about +Y to suit the arm.
     */
    rotation?: IAutoMovieQuaternion;

    /** The holding hand; whichever hand holds the prop when absent. */
    hand?: AutoMovieHumanSide;
  }
}

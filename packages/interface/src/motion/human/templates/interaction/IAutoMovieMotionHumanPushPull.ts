import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * Move a load along the floor by two handles or press it in place with open
 * palms.
 *
 * - `push`: the walk goes forward to `to`, the trunk leaning into the load.
 * - `pull`: the walk goes backward to `to`, the body facing the load it draws,
 *   the trunk leaning back.
 * - `drag`: the walk goes forward to `to` with the handles behind the body, the
 *   trunk leaning forward.
 *
 * A heavier load leans the trunk further and slows the walk. A load that does
 * not move (`moves: false`) is pressed for `duration` seconds standing in
 * place, both feet planted and the palms bearing on two named faces. A
 * stationary `pull` presses backward against a face that supports that
 * direction.
 */
export namespace IAutoMovieMotionHumanPushPull {
  /** Parameters: a load moved to a place, or one pressed where it stands. */
  export type IParams = ITravel | IPress;

  /** The load, its handles and its level. */
  export interface ILoad {
    /** The subject id of the load. */
    prop: string;

    /** The handle the left hand takes, an affordance id; `left` when absent. */
    left?: string;

    /** The handle the right hand takes, an affordance id; `right` when absent. */
    right?: string;

    /**
     * The load's level; `moderate` when absent. It is the resistance Lett and
     * McGill (2006) measured at that level: `light` 45.5 N, `moderate` 222.5 N
     * and `heavy` 400.5 N.
     */
    load?: "light" | "moderate" | "heavy";
  }

  /** A load moved along the floor. */
  export interface ITravel extends ILoad {
    /** The load moves; the default. */
    moves?: true;

    /** The direction of travel. */
    way: Way;

    /** Where the walk goes, world metres. */
    to: IAutoMovieVector3;
  }

  /** A load pressed standing in place. */
  export interface IPress extends ILoad {
    /** The load stays where it stands. */
    moves: false;

    /** The direction of the pressure. */
    way: Exclude<Way, "drag">;

    /**
     * Seconds of open-palm pressure, from `press` to `release`.
     *
     * @exclusiveMinimum 0
     */
    duration: number;
  }

  /** The direction of travel or stationary pressure. */
  export type Way = "push" | "pull" | "drag";
}

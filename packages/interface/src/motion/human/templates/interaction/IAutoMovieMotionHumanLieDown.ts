import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionHumanJoints } from "../../body/IAutoMovieMotionHumanJoints";

/**
 * Going down to the floor into a lying or sitting position.
 *
 * The body passes through the postures people use to get down, the reverse of
 * the rise VanSant codes (1988, Phys Ther 68:185). To lie on the back it sits
 * down and rolls back, to lie on a side it rolls on from there, and to lie face
 * down it kneels, goes onto hands and knees and lowers itself forward.
 */
export namespace IAutoMovieMotionHumanLieDown {
  /** Parameters. */
  export interface IParams {
    /**
     * Where the body starts: `standing`, or `low` on its knees or hands and
     * knees, which skips the kneel. `standing` when absent.
     */
    from?: "standing" | "low";

    /** The position; `supine` when absent. */
    kind?: IAutoMovieMotionHumanLieDown.Position;

    /**
     * Seconds held lying, at least 0; 2 when absent.
     *
     * @minimum 0
     */
    hold?: number;

    /** How it is performed. */
    manner?: IAutoMovieMotionManner;
  }

  /** A lying position. */
  export type Position =
    | "supine"
    | "prone"
    | "lateralLeft"
    | "lateralRight"
    | "sitLong"
    | "sitCrossed"
    | "sitSide";

  /** A floor posture: the whole body's tilt and its joints. */
  export interface IPose {
    /** Forward tilt, degrees. */
    pitch: number;

    /** Tilt toward the right, degrees. */
    roll: number;

    /** Clinical joint angles, degrees. */
    joints: IAutoMovieMotionHumanJoints.Angles;
  }
}

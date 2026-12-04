import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { kneelKeys } from "./kneelKeys";
import type { kneelPhaseTable } from "./kneelPhaseTable";
import type { prepareKneelClock } from "./prepareKneelClock";
import type { prepareKneelPhases } from "./prepareKneelPhases";

/*
 * What a kneel's body writer reads and what it is.
 */
export namespace kneelWrite {
  /*
   * What a kneel plan writes its body from.
   */
  export interface IScope {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The standing posture.
     */
    standing: IAutoMovieMotionHumanPosture;

    /*
     * The standing heading, degrees.
     */
    yaw: number;

    /*
     * The key states.
     */
    keys: kneelKeys.IKey[];

    /*
     * The phases between the keys, the ones the clock names.
     */
    phases: kneelPhaseTable.IPhase[];

    /*
     * The solved keys.
     */
    solved: kneelKeys.IKeys;

    /*
     * The kneeling hips' distance along the heading, metres.
     */
    kneeling: number;

    /*
     * The kneeling hips' offset aside, metres.
     */
    aside: IAutoMovieVector3;

    /*
     * The leg's length, metres.
     */
    length: number;

    /*
     * Each phase's feet and root line (`prepareKneelPhases`).
     */
    geometry: ReturnType<typeof prepareKneelPhases>;

    /*
     * The phase at a second (`prepareKneelClock`).
     */
    at: ReturnType<typeof prepareKneelClock<kneelPhaseTable.IPhase>>;

    /*
     * The balance weight at a travel time.
     * Parameter t: Travel seconds.
     * Returns: The weight.
     */
    weightAt: (t: number) => number;

    /*
     * The stepping leg's extension share (`kneel.REACH`).
     */
    REACH: number;

    /*
     * The lifted foot's turn's ease, seconds.
     */
    EASE: number;
  }

  /*
   * The hips' landed heights, once they are known: on the step's own
   * trajectory, and on the balance trajectory.
   */
  export interface ILanding {
    /*
     * The height on the step's own trajectory, metres, or undefined before it
     * is read.
     */
    key: number | undefined;

    /*
     * The height on the balance trajectory, metres, or undefined before it is
     * read.
     */
    balanced: number | undefined;
  }

  /*
   * The hips' place along the heading at a time.
   * Parameter t: Travel seconds.
   * Returns: The distance, metres.
   */
  export type Trajectory = (t: number) => number;

  /*
   * The body at a time.
   * Parameter posture: The posture under the body.
   * Parameter t: Travel seconds.
   * Parameter along: The hips' place along the heading asked by a trajectory's solve.
   * Returns: The posture.
   */
  export interface Write {
    (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      along?: number,
    ): IAutoMovieMotionHumanPosture;

    /** Read the foot phase once for the hip corrections at a single key. */
    prepare(
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): (along: number) => IAutoMovieMotionHumanPosture;
  }
}

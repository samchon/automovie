import type {
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { FingersGoal } from "./FingersGoal";
import type { IHandRead as IGestureHandsHandRead } from "./IHandRead";

/**
 * One gesture hand's prepared geometry and independently writable fingers.
 */
export interface IPrepared {
  /**
   * A live world-space hand request and fresh clinical finger triples for the
   * actual posture/goal at transport envelope [0,1]. An optional owned output
   * receives/returns the same fresh triples instead of a new map.
   */
  hand(
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieMotionHumanGestureStroke.IHand,
    envelope: number,
    output?: IAutoMovieMotionHumanPosture["joints"],
  ): IGestureHandsHandRead;

  /**
   * Fresh clinical finger joints from this actual shape/curl and envelope
   * [0,1], without requesting independent world hand geometry. Optional owned
   * output receives these fresh triples and is returned instead of a new
   * map.
   */
  fingers(
    goal: Pick<IAutoMovieMotionHumanGestureStroke.IHand, FingersGoal>,
    envelope: number,
    output?: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanPosture["joints"];
}

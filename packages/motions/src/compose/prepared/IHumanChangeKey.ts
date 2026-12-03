import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/*
 * One key of a change over the body beneath.
 */
export interface IHumanChangeKey {
  /*
   * Whether the change rests here or passes through.
   */
  type: "stop" | "pass";

  /*
   * The motion's second.
   */
  time: number;

  /*
   * The posture beneath, its joints all written.
   */
  beneath: IAutoMovieMotionHumanPosture;

  /*
   * The posture changed, its leg goals the feet it plants.
   */
  changed: IAutoMovieMotionHumanPosture;
}

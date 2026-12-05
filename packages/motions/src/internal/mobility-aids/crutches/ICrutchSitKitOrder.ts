import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionPropWear,
} from "@automovie/interface";

/**
 * One order's plan before the arms are traced.
 */
export interface ICrutchSitKitOrder {
  /**
   * Seconds.
   */
  duration: number;

  /**
   * Second the hands hold the crutches, from which the arms follow the goals.
   */
  ready: number;

  /**
   * The posture at a second, the arms' goals and the injured leg written.
   */
  posture: (t: number) => IAutoMovieMotionHumanPosture;

  /**
   * Contact windows.
   */
  contacts: IAutoMovieMotionHumanContactWindow[];

  /**
   * Events.
   */
  events: IAutoMovieMotionEvent[];

  /**
   * Holds kept after the act.
   */
  holds: IAutoMovieMotionPropHold[];

  /**
   * Props worn on a bone.
   */
  wears: IAutoMovieMotionPropWear[];

  /**
   * The base the act leaves.
   */
  base: IAutoMovieMotionHumanActionPlan["base"];
}

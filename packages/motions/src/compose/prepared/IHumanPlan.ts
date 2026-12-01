import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionWieldedTool,
} from "@automovie/interface";

/*
 * A body's motion as its planner solved it: what it decided once, and the
 * posture those decisions give as a function of the second. A command hands it
 * to `prepareHumanPlan`. What its posture track states beside the posture is
 * none when absent.
 */
export interface IHumanPlan
  extends Pick<
    IAutoMovieMotionHumanPreparedPosture,
    "legsStill" | "follows" | "still" | "placed" | "stop" | "verifyDisplayed"
  > {
  /* Seconds. */
  duration: number;

  /* The posture, with its goals, at a second in [0, duration]. */
  posture: (t: number) => IAutoMovieMotionHumanPosture;

  /* Its named instants, ratios of the duration. */
  events: readonly IAutoMovieMotionEvent[];

  /* Its contact windows, ratios of the duration. */
  contacts: readonly IAutoMovieMotionHumanContactWindow[];

  /* The hands it moves with no contact window; none when absent. */
  hands?: readonly ("left" | "right")[];

  /* The base it ends on; unchanged when absent. */
  base?: IAutoMovieMotionHumanBase;

  /* Props it takes in hand; none when absent. */
  holds?: readonly IAutoMovieMotionPropHold[];

  /* The tool it works with; none when absent. */
  wields?: IAutoMovieMotionWieldedTool;

  /* The props it drives; none when absent. */
  driven?: readonly IAutoMovieMotionHumanPreparedDrive[];

  /* The defaults it read; none when absent. */
  defaults?: readonly IAutoMovieMotionHumanDefault.IUse[];

  /* The measured quantities it drew; none when absent. */
  variations?: readonly IAutoMovieMotionHumanVariation.IUse[];
}

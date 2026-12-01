import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionWieldedTool,
} from "@automovie/interface";

/*
 * A body's motion as its planner solved it: what it decided once, and the
 * posture those decisions give as a function of the second. A command hands it
 * to `prepareHumanPlan`.
 */
export interface IHumanPlan {
  /* Seconds. */
  duration: number;

  /* The posture, with its goals, at a second in [0, duration]. */
  posture: (seconds: number) => IAutoMovieMotionHumanPosture;

  /* Its named instants, shares of the duration. */
  events: readonly IAutoMovieMotionEvent[];

  /* Its contact windows, shares of the duration. */
  contacts: readonly IAutoMovieMotionHumanContactWindow[];

  /* The seconds over which nothing a leg's fit reads moves; none when absent. */
  legsStill?: readonly [number, number];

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

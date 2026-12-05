import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionWieldedTool,
} from "@automovie/interface";

/**
 * A planner's fixed motion decisions and their posture by action second.
 *
 * `prepareHumanPlan` consumes this shape and retains its optional track data.
 */
export interface IHumanPlan
  extends Pick<
    IAutoMovieMotionHumanPreparedPosture,
    | "enteredChannels"
    | "legsStill"
    | "follows"
    | "still"
    | "placed"
    | "preparePlaced"
    | "stop"
    | "verifyDisplayed"
    | "balanceWindow"
    | "physicalWindow"
  >,
  Partial<
    Pick<IAutoMovieMotionHumanPreparedPart, "claims" | "mounts" | "wears">
  > {
  /** Its end, seconds. */
  end: number;

  /** The posture, with its goals, at a second in [0, end]. */
  posture: IAutoMovieMotionHumanActionPlan.Read;

  /** Prepare a posture reader for a fixed set of channels. */
  preparePosture?: IAutoMovieMotionHumanActionPlan["preparePosture"];

  /** Its named instants, ratios of the end. */
  events: readonly IAutoMovieMotionEvent[];

  /** The decisive event, when the planner names one. */
  decisive?: string;

  /** Its contact windows, ratios of the end. */
  contacts: readonly IAutoMovieMotionHumanContactWindow[];

  /** The hands it moves with no contact window; none when absent. */
  hands?: readonly ("left" | "right")[];

  /** The base it ends on; unchanged when absent. */
  base?: IAutoMovieMotionHumanBase;

  /** Props it takes in hand; none when absent. */
  holds?: readonly IAutoMovieMotionPropHold[];

  /** The tool it works with; none when absent. */
  wields?: IAutoMovieMotionWieldedTool;

  /** The props it drives; none when absent. */
  driven?: readonly IAutoMovieMotionHumanPreparedDrive[];

  /** The defaults it read; none when absent. */
  defaults?: readonly IAutoMovieMotionHumanDefault.IUse[];

  /** The measured quantities it drew; none when absent. */
  variations?: readonly IAutoMovieMotionHumanVariation.IUse[];
}

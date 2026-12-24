import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";
import type { IAutoMovieMotionHumanDefault } from "../human/authoring/IAutoMovieMotionHumanDefault";

/**
 * Fit ordered support durations independent of the publication clock.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartStanceSupport {
  /** Native operation selected by the declaration. */
  readonly type: "stanceSupport";

  /** Live inputs read when this operation is reached. */
  readonly props: IAutoMovieMotionHumanPartStanceSupport.IProps;

  /** Defaults to append only after the stance fits. */
  readonly defaults?: readonly IAutoMovieMotionHumanDefault.IUse[];
}

export namespace IAutoMovieMotionHumanPartStanceSupport {
  export interface IProps extends Omit<
    IAutoMovieMotionHumanBase.ISupportStances,
    "eventsOf"
  > {
    /** Publish extra events in order at the compiler's solved stance instants. */
    readonly events?: readonly IAutoMovieMotionHumanPartStanceSupport.IEvent[];
    readonly eventsOf?: never;
  }

  export interface IEvent {
    readonly name: string;
    /**
     * Zero-based index in `props.stances`, independent of the selected
     * entry route. Generated event names count any entry stances first.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly stance: number;
    readonly at: "stance" | "bear";
  }
}

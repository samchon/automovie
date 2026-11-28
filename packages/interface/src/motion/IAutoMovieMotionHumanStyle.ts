import type { IAutoMovieMotionHumanEffort } from "./IAutoMovieMotionHumanEffort";

/**
 * A performer's persistent movement style: sparse preferences the character
 * carries from action to action and from shot to shot, independent of skill,
 * body, load, props and the authored task.
 *
 * A preference only fills a free control that the action's own family already
 * honours, and only where the action does not set that control itself, so an
 * explicit action value always takes precedence. It never changes a cue,
 * contact, hold, target or outcome, and it draws no random numbers, so every
 * subject and action stream and same-seed playback stay as they were. Absent,
 * every action performs exactly as without a style.
 *
 * - `armSwing` fills `walk` and `run`'s own `armSwing`.
 * - `effort` fills the missing `weight`, `space` and `flow` factors of a
 *   `gesture`'s own `effort`. Effort `time` is no style factor: an action's
 *   timing belongs to its cue, its pace and the performer's skill.
 *
 * Other families take no preference. A hand that holds a prop keeps its grip
 * through any of them, because the family that carries it owns that arm.
 * `AutoMovieMotionHumanStyle.reaches` in `@automovie/motions` reports which
 * preference reaches an action and why another does not.
 */
export interface IAutoMovieMotionHumanStyle {
  /** Gait arm-swing scale in [0, 2] for `walk` and `run`; none when absent. */
  armSwing?: number;

  /**
   * Laban Effort weight, space and flow, each in [-1, 1], for a `gesture`; none
   * when absent.
   */
  effort?: IAutoMovieMotionHumanStyle.IEffort;
}

/** Contracts of a performer's movement style. */
export namespace IAutoMovieMotionHumanStyle {
  /** The Effort factors a style may prefer. */
  export type IEffort = Pick<
    IAutoMovieMotionHumanEffort.IEffort,
    "weight" | "space" | "flow"
  >;

  /** A style preference's name. */
  export type Preference = "armSwing" | "effort";

  /** Whether one preference reaches one action. */
  export type Reach = IApplied | IInactive;

  /** The preference fills the action's own control. */
  export interface IApplied {
    /** Discriminant. */
    type: "applied";

    /** The preference. */
    preference: Preference;
  }

  /** The preference does not reach the action. */
  export interface IInactive {
    /** Discriminant. */
    type: "inactive";

    /** The preference. */
    preference: Preference;

    /**
     * Why: the action sets the control itself, or its family has no such free
     * control.
     */
    reason: "explicit" | "unsupported";
  }
}

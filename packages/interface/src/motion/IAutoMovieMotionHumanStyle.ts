import type { IAutoMovieMotionHumanEffort } from "./IAutoMovieMotionHumanEffort";

/**
 * A performer's persistent movement style: sparse preferences the character
 * carries from action to action and from shot to shot, independent of skill,
 * body, load, props and the authored task.
 *
 * A preference fills a free control that its action family supports when the
 * action leaves that control unset. Values fixed by a registered row and values
 * explicitly set on an action take precedence. Cues, contacts, holds, targets
 * and outcomes remain authoritative.
 *
 * - `armSwing` fills `walk` and `run`'s own `armSwing`.
 * - `effort` fills the missing `weight`, `space` and `flow` factors of a
 *   `gesture`'s own `effort`. Effort `time` is no style factor: an action's
 *   timing belongs to its cue, its pace and the performer's skill.
 *
 * `AutoMovieMotionHumanStyle.reaches` in `@automovie/motions` reports which of
 * those preferences reach an action's parameters. The action still decides
 * which channels have room to vary, such as the arm that is free while the
 * other carries a prop. A style can also give the character a stable seed for
 * their share of any variation range that supports it.
 *
 * @example
 *   Reuse this value as `performer.style` in each shot.
 *   ```ts
 *   const rheaStyle: IAutoMovieMotionHumanStyle = {
 *   seed: "rhea",
 *   armSwing: 0.7,
 *   effort: { flow: -0.3 },
 *   };
 *   ```
 */
export interface IAutoMovieMotionHumanStyle {
  /**
   * A text seed that identifies the character's individual movement traits.
   * Reuse it across the character's shots, even when the subject id or take
   * seed changes. Choose different seeds for separate characters. The take seed
   * determines trial-to-trial scatter. When omitted, both draws use the take
   * seed as before. This seed only affects the character share of ranges read
   * by `AutoMovieMotionHumanVariation`.
   */
  seed?: string;

  /** Gait arm-swing scale in [0, 2] for `walk` and `run`; none when absent. */
  armSwing?: number;

  /**
   * Laban Effort weight, space and flow, each in [-1, 1], for a `gesture`.
   * Omitted factors leave the action's defaults in effect.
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

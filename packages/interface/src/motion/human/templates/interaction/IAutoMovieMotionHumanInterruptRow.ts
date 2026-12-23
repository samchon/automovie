/**
 * One legal way to cut an action into another: where in the source the cut may
 * fall, how the transition runs and where the target action is entered.
 *
 * `window` bounds the cut by shares in [0, 1] or by the source's event names;
 * `entry` is the target's share or event name to start from. `kind` selects the
 * transition:
 *
 * - `inertialize`: the target plays from its entry while the source's offset
 *   decays (Bollo 2018), over `blend` seconds.
 * - `redirect`: the target is the same family of movement continuing from the
 *   source's state, its effector superposing a new minimum-jerk unit toward the
 *   new goal (Flash and Henis 1991).
 * - `phase`: a cyclic movement continues on the matching foot event.
 *
 * `keep` names what the transition must carry unchanged: the stance foot's
 * plant, the guard, or a grip.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanInterruptRow {
  /** The earliest and latest cut, a share or a source event name each. */
  window: IAutoMovieMotionHumanInterruptRow.IWindow;

  /** How the transition runs. */
  kind: "inertialize" | "redirect" | "phase";

  /** Where the target is entered, a share or a target event name. */
  entry: number | string;

  /**
   * What the transition carries unchanged, by the rule of either action. Neither
   * a decay nor the rest of a redirected movement moves the arms of a `guard` or
   * the fingers of a `grip`. A limb in contact never moves with them, so a
   * `stanceFoot` stays whether named or not. The target can still move any of
   * them by its own parts.
   */
  keep?: readonly ("stanceFoot" | "guard" | "grip")[];

  /**
   * Offset decay time of an inertialized or phase transition, seconds. Zero
   * stops the movement of the source dead. When absent, the row meets a rule of
   * the other action that states any. When neither states any, a cut before the
   * end of the source is refused.
   */
  blend?: number;

  /**
   * The event a `phase` cut waits for in the source and enters the target at,
   * without its count; `entry` decides when absent.
   */
  marker?: string;
}

/** The cut window of an interrupt row. */
export namespace IAutoMovieMotionHumanInterruptRow {
  /** The source interval in which a cut may fall. */
  export interface IWindow {
    /** Its first share or source event name. */
    readonly start: number | string;

    /** Its last share or source event name. */
    readonly end: number | string;
  }
}

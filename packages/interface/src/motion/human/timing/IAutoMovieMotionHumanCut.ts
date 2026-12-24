import type { AutoMovieMotionHumanActionKey } from "../action/AutoMovieMotionHumanActionKey";
import type { IAutoMovieMotionHumanInterruptRow } from "../templates/interaction/IAutoMovieMotionHumanInterruptRow";

/**
 * Contracts of a law's declared cuts (`AutoMovieMotionHumanCut`).
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export namespace IAutoMovieMotionHumanCut {
  /**
   * One declared cut: the action it leads into (or `any`), and the interrupt
   * row the vocabulary reads (legal window, transition kind, target entry,
   * what is kept, blend), where the common window and blend may be named.
   */
  export interface IRow
    extends Omit<
      IAutoMovieMotionHumanInterruptRow,
      "window" | "kind" | "entry" | "blend"
    > {
    /** The action the cut leads into, or `any` for every action. */
    target: AutoMovieMotionHumanActionKey | "any";

    /**
     * The legal window in the source: shares in [0, 1] or the source's event
     * names, or a named window (`Window`).
     */
    window: IAutoMovieMotionHumanInterruptRow.IWindow | Window;

    /** The transition kind; `inertialize` when absent. */
    kind?: IAutoMovieMotionHumanInterruptRow["kind"];

    /**
     * Where the target is entered, a share in [0, 1] or a target event name;
     * its start (0) when absent.
     */
    entry?: IAutoMovieMotionHumanInterruptRow["entry"];

    /**
     * The blend: seconds (0 or more), or a named blend the scene gives its
     * seconds to; what the successor's rule states when absent. A cut before
     * the end of the action that neither rule gives seconds is refused.
     */
    blend?: number | Blend;
  }

  /** A law's whole cut table, from rows. */
  export interface ITable {
    /** The rows; at most one per target and overlapping window. */
    rows: readonly IRow[];
  }

  /**
   * A named legal window: any time (`anytime`), or from one of the phrase's
   * instants to the end: the stroke (`fromStroke`), its end (`fromStrokeEnd`)
   * or the relaxation (`fromRelax`).
   */
  export type Window = "anytime" | "fromStroke" | "fromStrokeEnd" | "fromRelax";

  /**
   * A named blend, slowest last: `reflex`, a blow that overrides what the body
   * was doing; `quick`, a defence; `smooth`, a voluntary change of one
   * gesture; `deliberate`, a change of the whole body's action. The scene
   * gives each its seconds.
   */
  export type Blend = "reflex" | "quick" | "smooth" | "deliberate";

  /** A cut from one cycle to another at a shared phase marker. */
  export interface IPhase {
    /** The cyclic action the cut leads into, or `any`. */
    target: AutoMovieMotionHumanActionKey | "any";

    /**
     * The event both cycles publish, without its count, such as
     * `leftHeelStrike`.
     */
    marker: string;

    /** The window in which a marker may be taken. */
    window: IAutoMovieMotionHumanInterruptRow.IWindow | Window;

    /** Seconds or a named blend after the marker. */
    blend: number | Blend;

    /** What the cut keeps, such as the stance foot. */
    keep: NonNullable<IAutoMovieMotionHumanInterruptRow["keep"]>;
  }
}

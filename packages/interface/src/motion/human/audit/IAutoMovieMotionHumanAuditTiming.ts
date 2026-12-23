import type { IAutoMovieMotionEvent } from "../../schedule/IAutoMovieMotionEvent";
import type { IAutoMovieMotionHumanContactWindow } from "../contact/IAutoMovieMotionHumanContactWindow";

/**
 * Whether what an action declares about its own time is coherent, and whether
 * its named instants fall where its contract says: in a stated order, and at
 * the same film second as a partner's.
 *
 * Everything that reads a plan trusts its declarations: an author cuts at an
 * event, a reaction aligns to one, the foot audit reads the plant windows. A
 * plan whose event lies outside its action, whose two events share a name,
 * whose window ends before it starts or whose decisive instant lies after its
 * end misleads all of them without any pose looking wrong. `faults` reads those
 * declarations against what their owners document; `order` and `shared` read
 * the named instants a law's contract speaks of.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export namespace IAutoMovieMotionHumanAuditTiming {
  /**
   * A placed action's declarations as the timing audit reads them.
   */
  export interface ISpan {
    /** The action's name, for findings. */
    name: string;

    /** Where the action's own clock starts, film seconds. */
    offset: number;

    /** Where the action takes the body over, film seconds. */
    entryTime: number;

    /** Where it ends, film seconds. */
    end: number;

    /** The part of the plan the audit reads. */
    plan: ISpanPlan;
  }

  /** The plan object of {@link ISpan}. */
  export interface ISpanPlan {
    /** The action's own length, seconds. */
    end: number;

    /** The named instants in seconds from the plan start. */
    events: readonly IAutoMovieMotionEvent[];

    /** The declared contact windows, shares of the duration. */
    contacts: readonly IAutoMovieMotionHumanContactWindow[];

    /** The name of the event at the decisive instant. */
    contact?: string;

    /** Seconds from the start to the contact a feint pretends. */
    feigned?: number;
  }
}

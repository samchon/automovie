import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanWrite } from "../everyday/IAutoMovieMotionHumanWrite";
import type { IAutoMovieMotionHumanHeldWorkSavedDriven } from "./IAutoMovieMotionHumanHeldWorkSavedDriven";
import type { IAutoMovieMotionHumanHeldWorkSavedPlaced } from "./IAutoMovieMotionHumanHeldWorkSavedPlaced";
import type { IAutoMovieMotionHumanHeldWorkSavedPushed } from "./IAutoMovieMotionHumanHeldWorkSavedPushed";
import type { IAutoMovieMotionHumanHeldWorkSavedTaken } from "./IAutoMovieMotionHumanHeldWorkSavedTaken";
import type { IAutoMovieMotionHumanHeldWorkWork } from "./IAutoMovieMotionHumanHeldWorkWork";

/**
 * Working a prop the hand already holds: its fingers drive the prop's own
 * articulations (scissor blades closed by the rings, a folding knife's blade
 * swung open, a chopstick pinched), the hand may carry it to a place before the
 * body (a tray raised on the palm, an umbrella over the head), and the prop may
 * take another prop onto one of its sockets (a morsel pinched between chopstick
 * tips). The grip never opens, so the prop stays in the palm's frame
 * throughout.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanHeldWork {
  /** The parameters of `workHeld`, tagged or saved before the tag. */
  export type IParams =
    | IAutoMovieMotionHumanHeldWorkWork
    | IAutoMovieMotionHumanHeldWorkSavedDriven
    | IAutoMovieMotionHumanHeldWorkSavedPlaced
    | IAutoMovieMotionHumanHeldWorkSavedTaken
    | IAutoMovieMotionHumanHeldWorkSavedPushed;

  /** One articulation driven to a travel. */
  export interface IDrive {
    /** The articulation affordance id on the held prop. */
    articulation: string;

    /** The travel it ends at: degrees for a turning kind, metres otherwise. */
    to: number;

    /**
     * The holding hand's digit that works it, kept on a contact riding the
     * articulation: the thumb in a scissor ring. The hold's fingers stay as
     * they are when absent.
     */
    by?: IDigit;
  }

  /** A digit of the holding hand kept on a moving contact of the held prop. */
  export interface IDigit {
    /** Which digit, on the holding hand. */
    digit: Digit;

    /** The contact it stays on, riding the driven articulation. */
    site: string;
  }

  /** A digit of one hand. */
  export type Digit = "thumb" | "index" | "middle" | "ring" | "little";

  /** A prop set on a socket, riding it from the instant it is set. */
  export interface IMount {
    /** The prop's subject id. */
    prop: string;

    /** The socket affordance id it rides. */
    point: string;
  }

  /**
   * A hand place in the performer's floor frame: the frame at the pelvis' floor
   * point, turned to the performer's heading.
   */
  export interface IPlace {
    /** Metres toward the holding hand's side. */
    out: number;

    /** Metres above the floor. */
    up: number;

    /** Metres ahead. */
    forward: number;

    /**
     * Keep the prop's declared up on the world's up, as a tray or an umbrella;
     * its attitude in the hand is kept when absent.
     */
    level?: boolean;
  }

  /**
   * A second held tool kept still on the work through a stroke: a fork's tines
   * pinning the food the knife saws.
   */
  export interface ISteady {
    /** The other hand's held tool. */
    tool: string;

    /** The tool's working-point affordance id. */
    tip: string;

    /**
     * The point on the writing surface it stays on, metres in the surface's X/Z
     * frame.
     */
    at: IAutoMovieMotionHumanWrite.IVertex;
  }

  /** The fields every held-work variant shares. */
  export interface IBase {
    /** The held prop's subject id. */
    prop: string;

    /** The holding hand; the one holding `prop` at entry when absent. */
    hand?: AutoMovieHumanSide;

    /** Articulations the holding hand's fingers drive, all over the same span. */
    drive?: readonly IDrive[];

    /**
     * Seconds of the work before tempo scaling; positive. Required: no natural
     * value is defined, so the author sets it (provisional: no timing study was
     * read).
     *
     * @exclusiveMinimum 0
     */
    duration: number;
  }
}

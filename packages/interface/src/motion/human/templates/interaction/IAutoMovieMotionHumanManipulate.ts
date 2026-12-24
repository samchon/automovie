import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * A keyed contact sequence: digits of one hand or both pressing sites of a prop
 * one after another, timed by the caller or by skill. Typing, a piano's keys, a
 * guitar's frets, a phone's keypad and a dial are the same structure.
 *
 * The prop's sites are its affordances, whose `+Y` points out of the site. Press
 * them with `AutoMovieMotionHumanHand.pressSites`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanManipulate {
  /** A digit of a hand. */
  export type Finger = "thumb" | "index" | "middle" | "ring" | "little";

  /** One contact of the sequence. */
  export interface IContact {
    /** The prop's affordance pressed. */
    site: string;

    /** The digit that presses it; the fingering chooses when absent. */
    digit?: IAutoMovieMotionHumanManipulate.Finger;

    /** The hand; the act's `side` when absent, the right when both hands play. */
    hand?: AutoMovieHumanSide;

    /**
     * Seconds from the act's start to the press; every contact gives it or none
     * does.
     */
    time?: number;

    /**
     * How far the site gives under the press, metres; the affordance's
     * `travel`, else typing's key travel.
     */
    depth?: number;
  }

  /** Parameters. */
  export interface IParams {
    /** The prop pressed. */
    prop: string;

    /** The contacts, in order; or none with a `text`. */
    contacts?: readonly IAutoMovieMotionHumanManipulate.IContact[];

    /**
     * A text typed on a keyboard prop (`AutoMovieArchetypeKeyboard.create`'s
     * `homeRow` and `keys`), instead of `contacts`.
     */
    text?: string;

    /** The hand when contacts do not name one, or both. */
    hand?: AutoMovieHumanSide | "both";

    /**
     * The digit of every contact that names none, so the fingering does not
     * choose: a thumb texting, a forefinger dialling.
     */
    digit?: IAutoMovieMotionHumanManipulate.Finger;
  }

  /** A press as planned. */
  export interface IPress {
    /** The pressing hand. */
    side: AutoMovieHumanSide;

    /** The pressing digit. */
    digit: IAutoMovieMotionHumanManipulate.Finger;

    /** The site, world metres. */
    site: IAutoMovieVector3;

    /** The site's outward unit normal, world. */
    normal: IAutoMovieVector3;

    /** Seconds from the act's start to the press. */
    time: number;

    /** How far the site gives, metres. */
    depth: number;
  }

  /** A contact with its site resolved into the world. */
  export interface IContactAt extends IAutoMovieMotionHumanManipulate.IContact {
    /** The site, world metres. */
    point: IAutoMovieVector3;

    /** The site's outward normal, world. */
    normal: IAutoMovieVector3;

    /** The press depth, metres. */
    depth: number;
  }
}

import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionFrameTargetSite } from "../../frame/IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionHumanDance } from "../templates/expression/IAutoMovieMotionHumanDance";
import type { IAutoMovieMotionHumanQuantity } from "./IAutoMovieMotionHumanQuantity";

/**
 * Strokes of a held baton, bow or stick (`AutoMovieMotionHumanInstrumentStroke`).
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export namespace IAutoMovieMotionHumanInstrumentStroke {
  /** One beat's tip position in shares of the figure's half size. */
  export interface IIctus {
    /** Offset toward the performer's midline. */
    inward: number;

    /** Offset up from the figure's centre. */
    up: number;
  }

  /** A bar's ordered ictuses and the beats on which they repeat. */
  export interface IBeatFigure {
    /** Subject of a held baton with a `tip` site. */
    baton: string;

    /** The ictus positions for one bar, in beat order. */
    ictuses: readonly [IIctus, IIctus, ...IIctus[]];

    /**
     * Bars to beat.
     *
     * @minimum 1
     * @multipleOf 1
     */
    bars: number;

    /** Beats per minute. A lock takes the beats from its cues and leaves this the closing beat. */
    bpm: number;

    /** Optional cue track in place of tempo. */
    lock?: IAutoMovieMotionHumanDance.IParams["lock"];
  }

  /** The hair of a held bow drawn across one point of a string. */
  export interface IBowHair {
    /** Subject of the held bow, with `hairFrog` and `hairTip` sites. */
    bow: string;

    /** A bar site whose +X follows the string and +Y faces out. */
    string: IAutoMovieMotionFrameTargetSite & { entity: string };

    /** Turn about the string in degrees, taking the hair's +Z across it. */
    tilt: number;

    /**
     * Sounding point as a signed share of string length from its centre.
     *
     * @minimum -0.5
     * @maximum 0.5
     */
    sounding: number;

    /** Opening and closing shares of hair length measured from the frog. */
    travel: readonly [from: number, to: number];

    /**
     * Approach and lift clearance out from the string, in metres.
     *
     * @exclusiveMinimum 0
     */
    clearance: number;
  }

  /** A held stick's stroke on a fixed surface. */
  export interface IStickStroke {
    /** The holding hand. */
    hand: AutoMovieHumanSide;

    /** Subject of the held stick, with a `face` site. */
    stick: string;

    /** The struck prop's upward-facing surface site. */
    surface: IAutoMovieMotionFrameTargetSite & { entity: string };

    /**
     * The raised face's height above the surface, in metres or as a quantity the
     * performer varies.
     *
     * @exclusiveMinimum 0
     */
    height: number | IAutoMovieMotionHumanQuantity;
  }
}

import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createGuitarArchetype } from "../../internal/instrument-construction/createGuitarArchetype";
import { GUITAR_BUILD } from "../../internal/stringed-instruments/GUITAR_BUILD";
import type { AutoMovieArchetypeCello } from "./AutoMovieArchetypeCello";
import type { AutoMovieArchetypeInstrument } from "./AutoMovieArchetypeInstrument";

/** Public operations for Auto Movie Archetype Guitar. */
export namespace AutoMovieArchetypeGuitar {
  /**
   * A steel-string guitar with a hollow waisted body, numbered fret and string
   * contacts and tuning pegs that turn.
   *
   * The guitar lies on its back with the neck along +X, the body to -X and
   * string1, the highest, on its +Z edge. The neck and body contacts support fretting and
   * strumming. The scale, nut and saddle are the Martin D-28's where the author
   * states none.
   *
   * @param params The source location, construction sizes and measured overrides.
   * @param seed The compiler seed for unresolved measured dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeGuitar.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeGuitar.Affordance,
    AutoMovieArchetypeInstrument.Dimension
  > {
    return createGuitarArchetype(params, seed);
  }

  /**
   * The dimensions the compiler resolves, in metres unless the draw
   * records kilograms. The compiler derives the neck reach, the board's length,
   * the playing length over the body, the neck's midpoint width, and the start
   * and span of midpoint fret contacts.
   */
  export type Dimension =
    | "bodyDepth"
    | "bodyLength"
    | "bodyWidth"
    | "mass"
    | "neckThickness"
    | "nut"
    | "saddle"
    | "scale"
    | "guitarNeckReach"
    | "guitarBoardLength"
    | "guitarFingerboardLength"
    | "guitarFingerboardMidWidth"
    | "guitarFirstFret"
    | "guitarFretStart"
    | "guitarFretSpan";

  /**
   * The affordance ids. The guitar lies on its back with its neck toward `+X`,
   * with `+Y` up:
   *
   * - `body`: the strings between the neck's joint and the saddle, where the
   *   strumming hand meets them, at their height over the soundboard; it runs
   *   that length along `X` and the saddle's string span along `Z`.
   * - `neck`: the neck from the body's joint to the nut, a bar the fretting hand
   *   grips in a power grip along its whole length, on the board's face with `+X`
   *   toward the nut; its flat fingerboard makes the grasp repeat after half a turn.
   * - `fret1` to the last fret: where a fingertip stops the strings behind each
   *   fret, midway between it and the fret before it (the nut for `fret1`), each
   *   a bar between the outer strings at the frets' height with `+X` along `+Z`.
   *   The frets stand at equal-temperament distances from the nut.
   * - `string1` to `string6`: each string's underside from the nut to the
   *   saddle, a bar framed at its middle with `+X` along it toward the nut.
   *   `string1` is the high E on the `+Z` edge, the player's right hand's side of
   *   the neck seen from the body; the outer strings span the build's share of
   *   the nut's width at the nut and the saddle's at the saddle.
   * - `string1Peg` to `string6Peg`: each string's tuning peg, turned either way.
   * - `lap`: the waist's `+Z` side with its normal toward the player's thigh
   *   when the neck points left and the board faces out.
   * - A left-handed guitar has `string1` and `lap` on the `-Z` side.
   * - `strapTail`: the strap button at the body's tail, out along `-X`;
   *   `strapHeel`: the one on the neck's heel, on the side away from `lap`.
   */
  export type Affordance =
    | `string${number}Peg`
    | "body"
    | "lap"
    | "neck"
    | "strapTail"
    | "strapHeel"
    | `fret${number}`
    | `string${number}`;

  /** Authored sizes in metres, mass in kilograms and ratios without units. */
  export type IParams = Partial<Record<"scale" | "nut" | "saddle", number>> &
    Record<"bodyLength" | "bodyWidth" | "bodyDepth" | "mass" | "neckThickness", number> & {
    location: IAutoMovieCompilerLocation;
    id?: string;

    /**
     * The player it is strung for. A left-handed one has its highest string
     * and its lap on the `-Z` side; right-handed when absent.
     */
    handed?: "right" | "left";

    /** Length of the headstock beyond the nut. */
    head: number;

    /** Width of the headstock, of the nut's. */
    headWidthRatio: number;

    /** What the guitar is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;
  };

  /** How a guitar is made. */
  export interface IBuild {
    /** The fret at which the neck meets the body. */
    joint: number;

    /** How many frets it has. */
    frets: number;

    /** Where the bouts and the waist lie along the body. */
    outline: AutoMovieArchetypeCello.IOutline;

    /** Width of the upper bout, of `bodyWidth`, which is the lower bout's. */
    upperBout: number;

    /** Width of the waist, of `bodyWidth`. */
    waist: number;

    /** Thickness of back and soundboard, of the body's depth. */
    plate: number;

    /** Thickness of the sides, of the body's width. */
    side: number;

    /** Depth of the neck's heel at the body, of the body's. */
    heel: number;

    /** The round hole in the soundboard. */
    soundHole: ISoundHole;

    /** Thickness of the fingerboard, of `neckThickness`, which includes it. */
    board: number;

    /** How far a fret stands out of the board, of the nut's width. */
    fret: number;

    /** The strings, in widths of the nut. */
    strings: IStrings;

    /** The plate that holds the strings on the soundboard. */
    bridge: IBridge;

    /** The headstock. */
    headstock: IHeadstock;

    /** The tuning pegs, three on either side. */
    pegs: IPegs;
  }

  /** The round sound hole. */
  export interface ISoundHole {
    /** Its diameter, of the body's width. */
    wide: number;

    /** Its middle from the tail, of the body's length. */
    up: number;
  }

  /** The six strings, in widths of the nut. */
  export interface IStrings {
    /** From the first to the sixth at the nut. */
    span: number;

    /** Each string's diameter from `string1` on. */
    gauges: readonly [number, number, number, number, number, number];

    /** Height of their undersides over the board's face at the nut. */
    nut: number;

    /** The same at the saddle. */
    saddle: number;
  }

  /** The bridge. */
  export interface IBridge {
    /** Its size across the body, of the body's width. */
    long: number;

    /** Its size along the strings, of the body's length. */
    broad: number;

    /** Its height, of the body's depth. */
    high: number;
  }

  /** The headstock. */
  export interface IHeadstock {
    /** Its thickness, of `neckThickness`. */
    thick: number;

    /** How far it falls back over each metre from the nut. */
    lean: number;
  }

  /** The tuning pegs. */
  export interface IPegs {
    /** The three posts' distances beyond the nut, of the headstock's length. */
    along: readonly [number, number, number];

    /** The posts' distance from the middle, of the headstock's width. */
    across: number;

    /** How far a peg turns either way, degrees. */
    turn: number;
  }

  /** The build of a guitar whose author states none. */
  export const BUILD: Readonly<IBuild> = GUITAR_BUILD;
}

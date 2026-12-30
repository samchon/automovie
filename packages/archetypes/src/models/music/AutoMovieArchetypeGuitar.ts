import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { INSTRUMENT_BANDS } from "../../internal/instrument-construction/INSTRUMENT_BANDS";
import { INSTRUMENT_BUILD_UNITS } from "../../internal/instrument-construction/INSTRUMENT_BUILD_UNITS";
import type { InstrumentDimension } from "../../internal/instrument-construction/InstrumentDimension";
import { createGuitarArchetype } from "../../internal/instrument-construction/createGuitarArchetype";
import { declareGuitarPart } from "../../internal/string-forms/declareGuitarPart";
import { GUITAR_BUILD } from "../../internal/stringed-instruments/GUITAR_BUILD";
import { GUITAR_COLORS } from "../../internal/stringed-instruments/GUITAR_COLORS";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeCello } from "./AutoMovieArchetypeCello";

/** Declares a steel-string guitar with frets, strings and tuning pegs. */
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
    InstrumentDimension
  > {
    return createGuitarArchetype(params, seed);
  }

  /**
   * A guitar as a composable part, at the sizes of {@link REFERENCE} and the published scale, nut
   * and saddle of {@link BANDS} where the author states no other.
   *
   * It lies as {@link create} lays it, with the places and pegs of {@link Affordance}, where
   * `string<n>` is framed on the string's own axis. The reference mass holds for these sizes with
   * {@link BUILD}. Any other guitar weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const { scale, nut, saddle } = INSTRUMENT_BANDS.guitar;
    return declareGuitarPart(params, {
      ...REFERENCE,
      scale: scale!.value,
      nut: nut!.value,
      saddle: saddle!.value,
    });
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE}, {@link BANDS} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<Exclude<keyof typeof REFERENCE, "mass"> | "scale" | "nut" | "saddle", PartMeasure>
      >
    > {
    /** The player it is strung for; right-handed when absent. */
    readonly handed?: "right" | "left";
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole guitar, kilograms. */
    readonly kg?: number;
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

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    INSTRUMENT_BUILD_UNITS;

  /** The published figures of a guitar. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    INSTRUMENT_BANDS.guitar;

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
   * - `string1Fret1` to the last fret of `string6`: the same place on one string, at its
   *   underside, framed as the bar of its fret.
   * - `string1` to `string6`: each string's underside from the nut to the
   *   saddle, a bar framed at its middle with `+X` along it toward the nut.
   *   `string1` is the high E on the `+Z` edge, the player's right hand's side of
   *   the neck seen from the body; the outer strings span the build's share of
   *   the nut's width at the nut and the saddle's at the saddle.
   * - `string1Peg` to `string6Peg`: each string's tuning peg, turned either way without a stop.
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
    | `string${number}Fret${number}`
    | `string${number}`;

  /** Authored sizes in metres, mass in kilograms and ratios without units. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Partial<Record<"scale" | "nut" | "saddle", number>> &
    Record<"bodyLength" | "bodyWidth" | "bodyDepth" | "mass" | "neckThickness", number> & {
    location?: IAutoMovieCompilerLocation;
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

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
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

    /** Chamfer of the neck's, the heel's and the headstock's sections, of half their depth. */
    sectionChamfer: number;

    /** How far the heel reaches into the body, of the body's length. */
    heelFoot: number;

    /** The heel's middle: its height up the neck, and its depth of that at the body. */
    heelMiddle: readonly [number, number];

    /** Where the heel runs out into the neck, of the neck's length. */
    heelTop: number;

    /** Length of the nut along the strings, in nut widths. */
    nutLength: number;

    /** Where the headstock reaches its whole width, of its length. */
    headTaper: number;

    /** Bevel of the bridge, of its height. */
    bridgeBevel: number;

    /** How far the bridge's middle lies behind the saddle, of the bridge's breadth. */
    bridgeAhead: number;

    /** The saddle along the strings, of the bridge's breadth, and across them, of the strings' span. */
    saddleSize: readonly [number, number];

    /** Radius and length of a strap button, in nut widths. */
    strapButton: readonly [number, number];

    /** Where the heel's strap button stands, of the neck's length from the heel's lower end. */
    heelButtonUp: number;

    /** Where a string enters the bridge: how far behind the saddle, of the bridge's breadth, and how high, of its height. */
    stringTail: readonly [number, number];

    /** Radius of a tuner's post, in nut widths. */
    postRadius: number;

    /** Heights over the headstock at which a string winds on its post and at which the post ends, in nut widths. */
    postRise: readonly [number, number];

    /** A tuner's gear along the neck, in height and across, in nut widths. */
    gear: readonly [number, number, number];

    /** Radius of a peg, in nut widths. */
    pegRadius: number;

    /** How far a peg reaches out of the headstock and how far out its head has its middle, in nut widths. */
    pegReach: readonly [number, number];

    /** A peg's head along the neck, in height and across, in nut widths. */
    pegHead: readonly [number, number, number];

    /** Bevel of a peg's head, in nut widths. */
    pegHeadBevel: number;

    /** Length of the thigh's contact, of the body's. */
    lapContact: number;

    /** Position of the lap contact from the tail as a share of body length. */
    lapStation: number;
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
  }

  /** The build of a guitar whose author states none. */
  export const BUILD: Readonly<IBuild> = GUITAR_BUILD;

  /**
   * What of a guitar has a color of its own:
   *
   * - `side`: the back and the sides.
   * - `top`: the soundboard.
   * - `neck`: the neck, its heel and the headstock.
   * - `board`: the fingerboard and the bridge.
   * - `bone`: the nut, the saddle and the strap buttons.
   * - `metal`: the frets, the strings and the tuners.
   */
  export type Colored = "side" | "top" | "neck" | "board" | "bone" | "metal";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = GUITAR_COLORS;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    bodyLength: 0.508,
    bodyWidth: 0.396875,
    bodyDepth: 0.123825,
    mass: 1.9277675725,
    neckThickness: 0.022,
    head: 0.19,
    headWidthRatio: 1.6,
  } as const;
}

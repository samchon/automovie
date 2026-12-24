import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createCelloArchetype } from "../../internal/cello/createCelloArchetype";
import { CELLO_BOW_BUILD } from "../../internal/cello/CELLO_BOW_BUILD";
import { CELLO_BUILD } from "../../internal/cello/CELLO_BUILD";
import { CELLO_UNITS } from "../../internal/cello/CELLO_UNITS";

/** Declares the seated cello and its bow. */
export namespace AutoMovieArchetypeCello {
  /**
   * Declare a cello standing on its endpin, belly toward `+Z`, or a bow lying
   * along `X`.
   *
   * @param params Source location, optional scene ID, the kind and every
   *   dimension of that kind.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createCelloArchetype(params, seed);
  }

  /** The cello or its bow. */
  export type Kind = "cello" | "bow";

  /**
   * - Cello: `endpin`, the knee contacts `upperBoutLeft` and `upperBoutRight`,
   *   `chestContact`, `neck`, `fingerboard`, `bridge` and `string1` (the highest)
   *   to `string4`; the pegs `string1Peg` to `string4Peg`, turned either way, and
   *   `endpinDraw`, the pin pushed up into the body.
   * - Bow: `screwTurn`, the end screw; `grip`, `hair`, `tip`, and the ends of the hair's ribbon, `hairFrog`
   *   and `hairTip`, facing out of the hair with `+X` from frog to tip.
   */
  export type Affordance =
    | "endpin"
    | "upperBoutLeft"
    | "upperBoutRight"
    | "chestContact"
    | "neck"
    | "fingerboard"
    | "bridge"
    | "string1"
    | "string2"
    | "string3"
    | "string4"
    | "string1Peg"
    | "string2Peg"
    | "string3Peg"
    | "string4Peg"
    | "endpinDraw"
    | "screwTurn"
    | "grip"
    | "hair"
    | "hairFrog"
    | "hairTip"
    | "tip";

  /**
   * Sizes in metres and the mass in kilograms. `bodyStop` is the distance from
   * the body's upper end down to the bridge. `projection` is the height over
   * the belly at which the fingerboard's line meets the bridge. The strings run
   * clear of the board as long as it is below `bridgeHeight`, by how much the
   * author decides.
   */
  export type Dimension =
    | "bodyLength"
    | "lowerBout"
    | "waist"
    | "upperBout"
    | "bodyDepth"
    | "bodyStop"
    | "neckLength"
    | "neckWidth"
    | "endpinLength"
    | "boardLength"
    | "projection"
    | "bridgeHeight"
    | "stringSpacing"
    | "length"
    | "stickDiameter"
    | "hairDrop"
    | "frogLength"
    | "mass";

  /** Parameters of either kind. */
  export type IParams = ICelloParams | IBowParams;

  /** Source location, optional scene ID and the dimensions of a kind. */
  export interface IShared extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    id?: string;
  }

  /** Parameters of the cello. */
  export interface ICelloParams extends IShared {
    kind: "cello";

    /** What the cello is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;
  }

  /** Parameters of the bow. */
  export interface IBowParams extends IShared {
    kind: "bow";

    /** What the bow is made to, over {@link BOW_BUILD}. */
    build?: Partial<IBowBuild>;
  }

  /** How a cello is made. */
  export interface IBuild {
    /** The body's outline between its widths. */
    outline: IOutline;

    /** Thickness of back and belly, of the body's depth. */
    plate: number;

    /** The two holes in the belly. */
    soundHole: ISoundHole;

    /** The neck and the board on it, in neck widths. */
    neck: INeck;

    /** Sections of the bridge from its feet to the strings. */
    bridge: readonly IBridgeSection[];

    /** The tailpiece's two ends. */
    tailpiece: ITailpiece;

    /** The strings, in string spacings. */
    strings: IStrings;

    /** The pegs. */
    pegs: IPegs;

    /** The endpin. */
    endpin: IEndpin;
  }

  /** Where the bouts and the waist's corners lie along the body. */
  export interface IOutline {
    /** Half the length of the round lower bout, of the body's. */
    lower: number;

    /** Half the length of the round upper bout, of the body's. */
    upper: number;

    /**
     * The waist's points from its lower corner up: `wide` from the middle, of the
     * waist's width, and `up` from the lower end, of the body's length.
     */
    waist: readonly Readonly<Record<"wide" | "up", number>>[];

    /**
     * How far round above its widest the lower bout runs before the waist begins,
     * degrees; 45 when absent.
     */
    lowerEnd?: number;

    /**
     * How far round below its widest the upper bout begins, degrees; 35 when
     * absent. A waist nearly as wide as the upper bout needs less.
     */
    upperEnd?: number;
  }

  /** A sound hole. */
  export interface ISoundHole {
    /** Its middle from the body's, of the waist. */
    across: number;

    /** Its width, of the waist. */
    width: number;

    /** Its length, of the body's. */
    length: number;
  }

  /** The neck and its fingerboard, in neck widths. */
  export interface INeck {
    /** Depth of the neck behind the board. */
    depth: number;

    /** Thickness of the board. */
    board: number;

    /** Width of the board at its lower end. */
    flare: number;
  }

  /** One section of the bridge. */
  export interface IBridgeSection {
    /** Its height off the belly, of the bridge's. */
    up: number;

    /** Its width, in string spacings. */
    wide: number;

    /** Its thickness, of the bridge's height. */
    thick: number;
  }

  /** The tailpiece's end at the gut and its end at the strings. */
  export interface ITailpiece {
    lower: ITailpieceEnd;
    upper: ITailpieceEnd;
  }

  /** One end of the tailpiece. */
  export interface ITailpieceEnd {
    /** Its height over the body's lower end, of the body's length. */
    up: number;

    /** Its width, in string spacings. */
    wide: number;

    /** Its height off the belly, of the bridge's. */
    off: number;
  }

  /** The four strings. */
  export interface IStrings {
    /** Diameter of a string, of the spacing. */
    thick: number;

    /** Their spacing at the nut, of that at the bridge. */
    nut: number;
  }

  /** The four pegs. */
  export interface IPegs {
    /** Each peg's height over the nut from `string1` on, of the neck's length. */
    along: readonly [number, number, number, number];

    /** How far a peg turns either way, degrees. */
    turn: number;
  }

  /** The endpin. */
  export interface IEndpin {
    /** Its diameter, of the string spacing. */
    thick: number;

    /** How far it slides into the body, of its length. */
    draw: number;
  }

  /** How a bow is made. */
  export interface IBowBuild {
    /** The end screw. */
    screw: IBowScrew;

    /** Diameter of the stick at its tip, of that at its frog. */
    taper: number;

    /** The winding before the frog. */
    winding: IWinding;

    /** The ribbon of hair, in stick diameters. */
    hair: IHair;

    /** Length of the tip's head, in stick diameters. */
    head: number;
  }

  /** The end screw of a bow. */
  export interface IBowScrew {
    /** Its length, of the frog's. */
    length: number;

    /** How far it turns either way, degrees. */
    turn: number;
  }

  /** The winding on the stick. */
  export interface IWinding {
    /** Its diameter, of the stick's. */
    thick: number;

    /** Its length, of the frog's. */
    length: number;
  }

  /** The ribbon of hair, in stick diameters. */
  export interface IHair {
    thick: number;
    wide: number;
  }

  /** The build of a cello whose author states none; all of it is authored. */
  export const BUILD: Readonly<IBuild> = CELLO_BUILD;

  /** The build of a bow whose author states none; all of it is authored. */
  export const BOW_BUILD: Readonly<IBowBuild> = CELLO_BOW_BUILD;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CELLO_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { cello: {}, bow: {} };

  /**
   * One size of each kind, in metres and kilograms. The projection of 81 mm is a
   * luthier's figure for a full-size cello; every other value is authored, not
   * measured.
   *
   * @reference https://cello.org/cnc/tim35.htm
   */
  export const REFERENCE = {
    cello: {
      bodyLength: 0.755,
      lowerBout: 0.44,
      waist: 0.23,
      upperBout: 0.34,
      bodyDepth: 0.12,
      bodyStop: 0.4,
      neckLength: 0.29,
      neckWidth: 0.045,
      endpinLength: 0.3,
      boardLength: 0.58,
      projection: 0.081,
      bridgeHeight: 0.09,
      stringSpacing: 0.012,
      mass: 4,
    },
    bow: {
      length: 0.71,
      stickDiameter: 0.009,
      hairDrop: 0.02,
      frogLength: 0.055,
      mass: 0.08,
    },
  } as const satisfies Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  >;
}

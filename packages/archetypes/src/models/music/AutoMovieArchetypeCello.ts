import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { CELLO_BOW_BUILD } from "../../internal/cello/CELLO_BOW_BUILD";
import { CELLO_BOW_COLORS } from "../../internal/cello/CELLO_BOW_COLORS";
import { CELLO_BUILD } from "../../internal/cello/CELLO_BUILD";
import { CELLO_COLORS } from "../../internal/cello/CELLO_COLORS";
import { CELLO_REFERENCE } from "../../internal/cello/CELLO_REFERENCE";
import { CELLO_UNITS } from "../../internal/cello/CELLO_UNITS";
import { declareCelloBowPart } from "../../internal/string-forms/declareCelloBowPart";
import { declareCelloPart } from "../../internal/string-forms/declareCelloPart";
import { createCelloArchetype } from "../../internal/stringed-instruments/createCelloArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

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

  /**
   * A cello or its bow as a composable part, at the sizes of {@link REFERENCE} where the author
   * states no other.
   *
   * Either lies as {@link create} lays it, with the places and controls of {@link Affordance}.
   * The reference mass holds for the reference sizes with {@link BUILD} or {@link BOW_BUILD}.
   * Any other one weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    return params.kind === "cello"
      ? declareCelloPart(params, REFERENCE.cello)
      : declareCelloBowPart(params, REFERENCE.bow);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The kind and what differs from its {@link REFERENCE} and build. */
  export type IPartParams = ICelloPartParams | IBowPartParams;

  /** What differs from the reference cello and {@link BUILD}. */
  export interface ICelloPartParams
    extends Readonly<
      Partial<Record<Exclude<keyof typeof CELLO_REFERENCE.cello, "mass">, PartMeasure>>
    > {
    readonly kind: "cello";
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole cello, kilograms. */
    readonly kg?: number;
  }

  /** What differs from the reference bow and {@link BOW_BUILD}. */
  export interface IBowPartParams
    extends Readonly<
      Partial<Record<Exclude<keyof typeof CELLO_REFERENCE.bow, "mass">, PartMeasure>>
    > {
    readonly kind: "bow";
    readonly build?: Readonly<Partial<IBowBuild>>;

    /** Mass of the whole bow, kilograms. */
    readonly kg?: number;
  }

  /** The cello or its bow. */
  export type Kind = "cello" | "bow";

  /**
   * - Cello: `endpin`, the knee contacts `leftUpperBout` and `rightUpperBout`,
   *   `chestContact`, `neck`, `fingerboard`, `bridge` and `string1` (the highest)
   *   to `string4`; `string1Stop1` onward, where a finger stops each string for
   *   each semitone above the open one, and `string1Bow` to `string4Bow`, where
   *   the bow crosses it midway between the bridge and the fingerboard's end,
   *   both out of the belly with `+X` along the string toward the nut; the pegs `string1Peg` to `string4Peg`, turned either way, and
   *   `endpinDraw`, the pin pushed up into the body, which its thumb screw
   *   `endpinScrew` holds until it is turned loose.
   * - Bow: `screwTurn`, the end screw; `grip`, `hair`, `tip`, and the ends of the hair's ribbon, `hairFrog`
   *   and `hairTip`, facing out of the hair with `+X` from frog to tip.
   */
  export type Affordance =
    | "endpin"
    | "leftUpperBout"
    | "rightUpperBout"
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
    | `string${1 | 2 | 3 | 4}Stop${number}`
    | `string${1 | 2 | 3 | 4}Bow`
    | "endpinDraw"
    | "endpinScrew"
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
  export interface IShared
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;
  }

  /** Parameters of the cello. */
  export interface ICelloParams extends IShared {
    kind: "cello";

    /** What the cello is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Parameters of the bow. */
  export interface IBowParams extends IShared {
    kind: "bow";

    /** What the bow is made to, over {@link BOW_BUILD}. */
    build?: Partial<IBowBuild>;

    /** What differs from {@link BOW_COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<BowColored, string>>>;
  }

  /**
   * The form of the wooden parts, the strings and the pegs that a cello and a
   * violin share.
   */
  export interface IBowedForm {
    /** Outside and inside of the ribs, of the plates' outline. */
    ribs: readonly [number, number];

    /** Chamfer of the neck's, the pegbox's and the tailpiece's sections, of half their depth. */
    sectionChamfer: number;

    /** Height of the board's face over the belly at the nut, of the bridge's. */
    boardRise: number;

    /** Height of the nut over the board's face, of the bridge's. */
    nutRise: number;

    /** Length of the nut along the strings, in neck widths. */
    nutLength: number;

    /** The heel's lower end: its height up the body, half its depth and how far its middle lies before the ribs', the last two of the body's depth. */
    heelFoot: readonly [number, number, number];

    /** The heel's middle, likewise, but its height up the neck. */
    heelMiddle: readonly [number, number, number];

    /** Where the heel runs out into the neck, of the neck's length. */
    heelTop: number;

    /** Width of the neck at the nut, of the board's. */
    neckAtNut: number;

    /** Width and depth of the pegbox at the scroll, in neck widths. */
    pegboxTip: readonly [number, number];

    /** How far the scroll's middle lies beyond the pegbox, in neck widths. */
    scrollBeyond: number;

    /** Radius and width of the scroll, in neck widths. */
    scrollSize: readonly [number, number];

    /** Radius of the scroll's eyes and the width over them, in neck widths. */
    scrollEyes: readonly [number, number];

    /** Chamfer of the bridge, of its thickness. */
    bridgeChamfer: number;

    /** Radius of a sound hole's ends, of its width. */
    soundHoleCorner: number;

    /** Thickness of the tail gut, of a string's. */
    tailGut: number;

    /** How far the gut reaches into the tailpiece, and a string into its upper end, of the body's length. */
    tailGutTuck: number;

    /** Where the gut bends over the lower end: how far below it, of the body's length, and how high, of the way from the ribs' middle to the belly. */
    tailGutBend: readonly [number, number];

    /** How far below the lower end the gut ends, of the body's length. */
    tailGutEnd: number;

    /** Height at which a string ends over its peg's middle, in neck widths. */
    stringEnd: number;

    /** Radius of a peg, in neck widths. */
    pegRadius: number;

    /** How far a peg reaches from the pegbox's middle, away from its head and toward it, in neck widths. */
    pegReach: readonly [number, number];

    /** Length along the peg, breadth and thickness of a peg's head, in neck widths. */
    pegHead: readonly [number, number, number];

    /** Bevel of a peg's head, in neck widths. */
    pegHeadBevel: number;

    /** Where a peg's head has its middle, in neck widths from the pegbox's. */
    pegHeadAt: number;

    /**
     * How many semitones above the open string have their place on each string. A
     * place beyond the fingerboard's end has no board under it.
     *
     * @type uint32
     */
    stops: number;
  }

  /** How a cello is made. */
  export interface IBuild extends IBowedForm {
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

    /** Length of the pegbox, of the neck's. */
    pegbox: number;

    /** How far the pegbox leans back, of its length. */
    pegboxLean: number;

    /** How far the endpin reaches into the body, of the body's length. */
    endpinTuck: number;

    /** The button that holds the endpin: its length of the body's and its radius in string spacings. */
    endButton: readonly [number, number];

    /** Bore of that button, of the pin's diameter. */
    endButtonBore: number;

    /** Length of the knees' and the chest's contacts, of the body's. */
    kneeContact: number;

    /** Width of the chest's contact, of the upper bout, and its height up the body. */
    chestContact: readonly [number, number];

    /** Opening of a hand round the neck, in neck widths, and its length of the neck's. */
    neckContact: readonly [number, number];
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
  }

  /** The endpin. */
  export interface IEndpin {
    /** Its diameter, of the string spacing. */
    thick: number;

    /** How far it slides into the body, of its length. */
    draw: number;

    /** The thumb screw in the side of the end button that clamps it. */
    screw: IEndpinScrew;
  }

  /** The screw that clamps the endpin, its sizes in string spacings. */
  export interface IEndpinScrew {
    /** Diameter of its shank and its wing. */
    thick: number;

    /** How far it stands out of the end button. */
    reach: number;

    /** Length of the wing across its end, which the fingers turn. */
    wing: number;

    /** Degrees that loosen it. */
    turn: number;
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

    /** Radius of the end screw, in stick diameters. */
    screwRadius: number;

    /** Inside of the winding, of the stick's diameter. */
    windingBore: number;

    /** Width of the frog, in stick diameters. */
    frogWidth: number;

    /** Bevel of the frog and the tip's head, in stick diameters. */
    bevel: number;

    /** How far the tip's head rises over the stick's lower side, in stick diameters. */
    tipOver: number;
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

  /** The build of a cello whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = CELLO_BUILD;

  /** The build of a bow whose author states none; the sizes are estimates. */
  export const BOW_BUILD: Readonly<IBowBuild> = CELLO_BOW_BUILD;

  /**
   * What of a cello and of a violin has a color of its own:
   *
   * - `back`: the back, the neck and the pegbox.
   * - `rib`: the ribs and the scroll.
   * - `belly`: the belly.
   * - `board`: the fingerboard, the nut, the tailpiece and the pegs.
   * - `bridge`: the bridge.
   * - `string`: the strings.
   */
  export type BowedColored =
    | "back"
    | "rib"
    | "belly"
    | "board"
    | "bridge"
    | "string";

  /** What of a cello has a color of its own: its endpin beside those. */
  export type Colored = BowedColored | "endpin";

  /**
   * What of a bow has a color of its own:
   *
   * - `stick`: the stick.
   * - `screw`: the end screw.
   * - `winding`: the winding.
   * - `hair`: the hair.
   * - `frog`: the frog.
   * - `tip`: the tip's head.
   */
  export type BowColored =
    | "stick"
    | "screw"
    | "winding"
    | "hair"
    | "frog"
    | "tip";

  /** The colors of a cello whose author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = CELLO_COLORS;

  /** The colors of a bow whose author states none; all of them are authored. */
  export const BOW_COLORS: Readonly<Record<BowColored, string>> =
    CELLO_BOW_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CELLO_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { cello: {}, bow: {} };

  /**
   * One size of each kind, in metres and kilograms. The projection of 81 mm is
   * a luthier's figure for a full-size cello; every other value is an estimate.
   */
  export const REFERENCE = CELLO_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      cello: true,
      bow: true,
    }),
  } as const;
}

import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { INSTRUMENT_BANDS } from "../../internal/instrument-construction/INSTRUMENT_BANDS";
import { INSTRUMENT_BUILD_UNITS } from "../../internal/instrument-construction/INSTRUMENT_BUILD_UNITS";
import type { InstrumentDimension } from "../../internal/instrument-construction/InstrumentDimension";
import type { VIOLIN_SIZES } from "../../internal/instrument-construction/VIOLIN_SIZES";
import { createViolinArchetype } from "../../internal/instrument-construction/createViolinArchetype";
import { declareViolinPart } from "../../internal/string-forms/declareViolinPart";
import { VIOLIN_BUILD } from "../../internal/stringed-instruments/VIOLIN_BUILD";
import { VIOLIN_COLORS } from "../../internal/stringed-instruments/VIOLIN_COLORS";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeCello } from "./AutoMovieArchetypeCello";

/** Declares a violin with its strings, neck and pegs. */
export namespace AutoMovieArchetypeViolin {
  /**
   * A violin with a hollow body, four bowed-string contacts, a neck grasp and
   * pegs that turn, of one of five published sizes or of the author's own.
   *
   * The violin lies on its back with the neck along +X and string1, the
   * highest, on its +Z edge. The bow is made separately with
   * `AutoMovieArchetypeViolinBow.create`.
   *
   * @param params The source location, construction sizes and measured overrides.
   * @param seed The compiler seed for unresolved measured dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeViolin.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeViolin.Affordance,
    InstrumentDimension
  > {
    return createViolinArchetype(params, seed);
  }

  /**
   * A violin as a composable part, at the published measures of its size and {@link REFERENCE}
   * where the author states no other.
   *
   * It lies as {@link create} lays it, with the places and pegs of {@link Affordance}. The
   * reference mass holds for the full size with {@link BUILD}. Any other violin weighs by its
   * matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareViolinPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the published measures, {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "scroll", PartMeasure>>> {
    /** Which published measures the sizes left out are taken from; `4/4` when absent. */
    readonly size?: Size;

    /** The player it is strung for; right-handed when absent. */
    readonly handed?: "right" | "left";
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole violin, kilograms. */
    readonly kg?: number;
  }

  /**
   * The dimensions the compiler resolves, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "bodyLength"
    | "bridgeHeight"
    | "bridgeSpacing"
    | "fingerboard"
    | "lowerBout"
    | "mass"
    | "neck"
    | "neckThickness"
    | "nutSpacing"
    | "rib"
    | "scale"
    | "upperBout"
    | "waist";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    INSTRUMENT_BUILD_UNITS;

  /** The published figures of a full-size violin. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    INSTRUMENT_BANDS.violin;

  /**
   * The affordance ids. The violin lies on its back with its neck toward `+X`:
   *
   * - `neck`: the neck from the body to the nut, a bar the left hand grips in a
   *   power grip across the neck's thickness, framed at its middle with `+Y` up
   *   and `+X` toward the nut; its flat fingerboard makes the grasp repeat
   *   after half a turn.
   * - `string1` to `string4`: each string from the nut, at the neck's thickness
   *   above the top, to the bridge, at the bridge's height. Each is a bar
   *   framed at its middle with `+Y` up and `+X` along it toward the nut.
   *   `string1` is the E on the `+Z` edge, on the `-Z` edge of a left-handed
   *   violin, and the strings are spaced as the luthiers' table gives at the
   *   nut and the bridge.
   * - `string1Stop1` onward: where a finger stops each string for each semitone
   *   above the open one, as many as the build's `stops`, framed as its string.
   * - `string1Bow` to `string4Bow`: where the bow crosses each string, midway
   *   between the bridge and the fingerboard's end, framed as its string.
   * - `string1Peg` to `string4Peg`: each string's peg, turned either way without a stop.
   */
  export type Affordance =
    | "neck"
    | `string${number}`
    | `string${number}Stop${number}`
    | `string${number}Bow`
    | `string${number}Peg`;

  /** Authored sizes in metres and mass in kilograms. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Partial<Record<Dimension, number>> & { mass: number } & {
    location?: IAutoMovieCompilerLocation;
    id?: string;

    /**
     * The player it is strung for. A left-handed one has its highest string
     * on the `-Z` edge; right-handed when absent.
     */
    handed?: "right" | "left";

    /** From the nut to the scroll's far end. */
    scroll: number;

    /**
     * Which published measures the sizes left out are taken from; `4/4` when
     * absent.
     */
    size?: Size;

    /** What the violin is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /** The sizes violins are sold in. */
  export type Size = keyof typeof VIOLIN_SIZES;

  /** How a violin is made. */
  export interface IBuild
    extends AutoMovieArchetypeCello.IBowedForm,
    Pick<
      AutoMovieArchetypeCello.IBuild,
      "outline" | "plate" | "soundHole" | "bridge" | "tailpiece"
    > {
    /** The fingerboard. */
    neck: IBoard;

    /** Diameter of a string, of the spacing at the bridge. */
    string: number;

    /** The pegs. */
    pegs: IPegs;

    /** How far the pegbox leans back, of its length. */
    pegboxLean: number;

    /** The end button: its radius of the strings' width at the bridge, and how far it stands out of the body and reaches into it, of the body's length. */
    endButton: readonly [number, number, number];
  }

  /** The fingerboard. */
  export interface IBoard {
    /** Its thickness, of its width at the nut. */
    board: number;

    /** Its width at the lower end, of that at the nut. */
    flare: number;

    /** Its length, of the strings'. */
    length: number;

    /** The height over the belly at which its line meets the bridge, of the bridge's. */
    projection: number;
  }

  /** The four pegs. */
  export interface IPegs {
    /** Each peg's distance beyond the nut from `string1` on, of the pegbox's length. */
    along: readonly [number, number, number, number];
  }

  /** The build of a violin whose author states none. */
  export const BUILD: Readonly<IBuild> = VIOLIN_BUILD;

  /**
   * What of a violin has a color of its own: `endButton` beside those of
   * {@link AutoMovieArchetypeCello.BowedColored}.
   */
  export type Colored = AutoMovieArchetypeCello.BowedColored | "endButton";

  /** The colors of a violin whose author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = VIOLIN_COLORS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    size: kindsOf<Size>({
      "1/4": true,
      "1/2": true,
      "3/4": true,
      "7/8": true,
      "4/4": true,
    }),
  } as const;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = { scroll: 0.09, mass: 0.45 } as const;
}

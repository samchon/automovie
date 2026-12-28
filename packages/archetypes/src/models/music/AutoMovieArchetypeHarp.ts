import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { HARP_BUILD } from "../../internal/harp/HARP_BUILD";
import { HARP_COLORS } from "../../internal/harp/HARP_COLORS";
import { HARP_DRESS } from "../../internal/harp/HARP_DRESS";
import { HARP_REFERENCE } from "../../internal/harp/HARP_REFERENCE";
import { HARP_UNITS } from "../../internal/harp/HARP_UNITS";
import { createHarpArchetype } from "../../internal/harp/createHarpArchetype";
import { declareHarpPart } from "../../internal/string-forms/declareHarpPart";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares a floor harp. */
export namespace AutoMovieArchetypeHarp {
  /**
   * Declare a small floor harp: a hollow sound box leaning back toward the
   * player, a pillar in front, a curved neck between them and strings from the
   * soundboard to pins in the neck, twenty-two on the white keys from C3 to C6
   * where the author states none.
   *
   * The origin lies on the floor under the sound box's top. The player sits
   * on the `-Z` side with the box against a shoulder, and the pillar stands
   * at `+Z`. The longest string is nearest the pillar. Strings neither bend
   * nor sound here.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHarp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHarp.Affordance,
    AutoMovieArchetypeHarp.Dimension
  > {
    const { detail, ...harp } = params;
    return dressModel(createHarpArchetype(harp, seed), detail, HARP_DRESS);
  }

  /**
   * A floor harp as a composable part, at the sizes of {@link REFERENCE} where the author states
   * no other.
   *
   * It stands as {@link create} stands it, and its strings and pins have the names of
   * {@link Affordance}, by pitch, so another set of strings leaves the names of the others as they
   * are. The reference mass holds for the reference sizes with {@link BUILD}. Any other harp
   * weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHarpPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole harp, kilograms. */
    readonly kg?: number;
  }

  /**
   * Places and controls:
   *
   * - `string48` to `string84`: the strings by the MIDI number of their open
   *   pitch, white keys only; those of the build where the author states one.
   * - `pin48` to `pin84`: the tuning pins, each turned about its own axis by a
   *   key on its end. A string's pull does not follow its pin.
   * - `shoulder`: the box's upper end, which leans on the player.
   */
  export type Affordance = `string${number}` | `pin${number}` | "shoulder";

  /**
   * The measurements, metres except where stated:
   *
   * - `height`: the pillar's top above the floor.
   * - `depth`: from the pillar to the sound box's top.
   * - `shoulderHeight`: the sound box's top above the floor.
   * - `neckRise`: the neck above the sound box where they meet.
   * - `footHeight`: the foot under the pillar and sound box.
   * - `boxWidth`: the sound box across.
   * - `boxThickness`: the sound box square to its board.
   * - `pillarDiameter`: the pillar.
   * - `neckWidth`: the neck's square section.
   * - `stringDiameter`: the lowest string; the others grow thinner evenly.
   * - `mass`: the whole harp, kilograms.
   */
  export type Dimension =
    | "height"
    | "depth"
    | "shoulderHeight"
    | "neckRise"
    | "footHeight"
    | "boxWidth"
    | "boxThickness"
    | "pillarDiameter"
    | "neckWidth"
    | "stringDiameter"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams
    extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `harp`. */
    id?: string;

    /** What the harp is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * What has a color of its own: the `frame` of foot, box, pillar and neck, the
   * `soundboard`, the `strings` and the tuning `pins`.
   */
  export type Colored = "frame" | "soundboard" | "strings" | "pins";

  /** The color of each where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = HARP_COLORS;

  /** How a harp is made and strung. */
  export interface IBuild {
    /** The strings' open pitches as MIDI numbers, the longest string first. */
    pitches: readonly number[];

    /** Shares of the neck from the pillar between which the strings hang. */
    row: Readonly<Record<"from" | "to", number>>;

    /**
     * Where the neck's middle leaves the straight line from the pillar's top to the
     * sound box's, in order from the pillar. Empty, the neck is straight.
     */
    neck: readonly INeckPoint[];

    /** Height of the neck, of its width across the strings, `neckWidth`. */
    neckHeight: number;

    /** Thickness of the sound box's boards, of `boxThickness`. */
    board: number;

    /** Diameter of the highest string, of the lowest one's. */
    highest: number;

    /** The tuning pins through the neck. */
    pins: IPins;
  }

  /** One bend of the neck. */
  export interface INeckPoint {
    /**
     * Share of the way from the pillar to the sound box.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    at: number;

    /** Over the straight line, of `depth`; negative below it. */
    rise: number;
  }

  /** The tuning pins, in widths of the neck. */
  export interface IPins {
    /** From the neck's side to the middle of the strings. */
    aside: number;

    /** How far a pin stands out beyond the middle of the strings. */
    past: number;

    /** Diameter of a pin. */
    thick: number;

    /** How far a pin stands out on the side away from the strings. */
    out: number;
  }

  /** The build of a harp whose author states none; all of it is an estimate. */
  export const BUILD: Readonly<IBuild> = HARP_BUILD;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HARP_UNITS;

  /** One layout to pass to {@link create}. Its sizes are estimates. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    HARP_REFERENCE;
}

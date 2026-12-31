import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { kindsOf } from "../../internal/templates/stylus/authored-measures/kindsOf";
import { declareStylusPart } from "../../internal/templates/stylus/device-forms/declareStylusPart";
import { STYLUS_BANDS } from "../../internal/templates/stylus/digital-stylus/STYLUS_BANDS";
import { STYLUS_COLORS } from "../../internal/templates/stylus/digital-stylus/STYLUS_COLORS";
import { STYLUS_MODELS } from "../../internal/templates/stylus/digital-stylus/STYLUS_MODELS";
import { STYLUS_REFERENCE } from "../../internal/templates/stylus/digital-stylus/STYLUS_REFERENCE";
import { STYLUS_UNITS } from "../../internal/templates/stylus/digital-stylus/STYLUS_UNITS";
import type { IDetailOptions } from "../../internal/templates/stylus/IDetailOptions";

/** Declares a tablet drawing pen with a side button and an eraser end. */
export namespace AutoMovieArchetypeStylus {
  

  /**
   * A stylus as a composable part: the read pen `model`, or the author's own sizes, with the
   * layout of {@link REFERENCE} where the author states no other.
   *
   * It lies as {@link create} lays it, and its places have the same names. A published mass
   * holds for the published sizes, and any other pen weighs by its matter unless `kg`
   * states it.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareStylusPart(params);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The pen and what differs from it. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Where length, diameter and mass come from: `published` (default) or `specimen`. */
    readonly sizes?: "published" | "specimen";

    /** The read pen, `surfacePen` when absent. */
    readonly model?: Model;

    /** Mass of the whole pen, kilograms. */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Places and controls of the stylus.
   *
   * - `grip`: the precision grasp round the barrel between the nose and the side
   *   button.
   * - `tip`: the drawing point, facing `+Z`.
   * - `eraserEnd`: the erasing face at the other end, facing `-Z`.
   * - `sideButton`: the button on the barrel, pressed along `-Y`.
   * - `sideButtonPush`: the button's top, which a finger presses, moving with it.
   */
  export type Affordance =
    | "grip"
    | "tip"
    | "eraserEnd"
    | "sideButton"
    | "sideButtonPush";

  /**
   * A read pen, whose length, diameter and mass belong together:
   *
   * - `surfacePen`: Microsoft's Surface Pen.
   * - `proPen2`: Wacom's Pro Pen 2.
   */
  export type Model = keyof typeof STYLUS_MODELS;

  /**
   * Measurements one pen's maker publishes: the whole length and the barrel
   * diameter in metres, and the mass in kilograms.
   */
  export type Published = "length" | "diameter" | "mass";

  /**
   * Measurements `params` may leave out: those of the pen, and the button's
   * travel in metres, which a seed draws from {@link BANDS}.
   */
  export type Drawn = Published | "buttonTravel";

  /**
   * Layout the author states, in metres.
   *
   * - `noseLength`: length of the taper that ends in the tip.
   * - `eraserLength`: length of the eraser at the other end.
   * - `buttonLength`: length of the side button along the barrel.
   * - `buttonWidth`: width of the side button across the barrel.
   * - `buttonRise`: height of the released button above the barrel.
   * - `buttonSetback`: distance from the tip back to the button's middle.
   */
  export type Authored =
    | "noseLength"
    | "eraserLength"
    | "buttonLength"
    | "buttonWidth"
    | "buttonRise"
    | "buttonSetback";

  /** Every measurement of the stylus. */
  export type Dimension = Drawn | Authored;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    STYLUS_UNITS;

  /** Source location, optional scene ID, the layout and any fixed measurement. */
  export interface IParams
    extends
      IDetailOptions,
      Record<Authored, number>,
      Partial<Record<Drawn, number>> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `stylus`. */
    id?: string;

    /**
     * Where the length, diameter and mass come from: `published`, the default,
     * takes them from a read pen, and `specimen` requires the author's own.
     */
    sizes?: "published" | "specimen";

    /** The read pen, drawn from the seed when absent. A specimen has none. */
    model?: Model;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The parts that have a color of their own. */
  export type Colored = "eraser" | "nose" | "barrel" | "button";

  /** A stylus's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> = STYLUS_COLORS;

  /** The published length, diameter and mass of each read pen. */
  export const MODELS: Readonly<
    Record<Model, { readonly figures: Readonly<Record<Published, number>> }>
  > = STYLUS_MODELS;

  /** The measured range of the button's travel, with its unit and source. */
  export const BANDS: Readonly<Record<"buttonTravel", IAutoMovieModelBand>> =
    STYLUS_BANDS;

  /**
   * One layout for display and for callers without a measured stylus. Its sizes
   * are estimates that an author can state over. Pass it, or your own, to
   * {@link create}.
   */
  export const REFERENCE: Readonly<Record<Authored, number>> = STYLUS_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(STYLUS_MODELS),
  } as const;
}

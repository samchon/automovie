import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { CLEANING_BANDS } from "../../../internal/handheld-accessories/CLEANING_BANDS";
import { CLEANING_FORMS } from "../../../internal/handheld-accessories/CLEANING_FORMS";
import { CLEANING_UNITS } from "../../../internal/handheld-accessories/CLEANING_UNITS";
import { createCleaningArchetype } from "../../../internal/handheld-accessories/createCleaningArchetype";
import { declareCleaningPart } from "../../../internal/household-parts/declareCleaningPart";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

/** A thing a hand wipes or scrubs with: a cloth folded flat or a sponge. */
export namespace AutoMovieArchetypeCleaning {
  /**
   * A thing a hand wipes or scrubs with: a cloth folded flat or a sponge.
   *
   * It lies flat on a surface centred over the origin. `grip` is the hold at
   * its middle, pinched for a cloth and closed round for a sponge, its
   * thickness the aperture; `face` its underside, facing down, the side that
   * meets what is wiped.
   *
   * @param params Source location, kind and any authored dimension.
   * @param seed Draws within each free dimension's band.
   * @returns The cleaning prop declaration.
   */
  export function create(
    params: AutoMovieArchetypeCleaning.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCleaning.Affordance,
    AutoMovieArchetypeCleaning.Dimension
  > {
    return createCleaningArchetype(params, seed);
  }

  /**
   * The kinds:
   *
   * - `cloth`: a cleaning cloth folded in four.
   * - `sponge`: a kitchen sponge.
   */
  export type Kind = "cloth" | "sponge";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    cloth: true,
    sponge: true,
  });

  /** What each kind is built of where its author says nothing. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = CLEANING_FORMS;

  /** What the thing is made of. */
  export interface IForm {
    /** What it is made of. */
    material: AutoMovieModelMaterial;

    /** Its colour, as `#rrggbb`. */
    color: string;
  }

  /**
   * The affordance ids:
   *
   * - `grip`: the hold at the middle.
   * - `face`: the underside, facing down.
   */
  export type Affordance = "grip" | "face";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`, `length`, `thickness`: the thing's as it lies.
   * - `mass`: kilograms.
   */
  export type Dimension = "width" | "length" | "thickness" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = CLEANING_UNITS;

  /**
   * The parameters: source location, kind, and any size the author states in
   * place of the cited one. A sponge's mass must be weighed.
   */
  export type IParams = ICloth | ISponge;

  /** What both kinds take. */
  export interface IBase extends Partial<Record<Dimension, number>> {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** What differs from the kind's build in {@link FORMS}. */
    form?: Readonly<Partial<IForm>>;

    /** Its color in place of its form's, as `#rrggbb`. */
    color?: string;

    /** The model's id, unique in a scene; the kind when absent. */
    id?: string;
  }

  /** A folded cloth. */
  export interface ICloth extends IBase {
    /** Which thing. */
    kind: "cloth";

    /** What was measured of the folded cloth; absent, it lies stiff. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** A sponge. */
  export interface ISponge extends IBase {
    /** Which thing. */
    kind: "sponge";

    /** How deep the sponge gives under measured loads; absent, it is firm. */
    squeeze?: IAutoMovieModelYieldSqueeze;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = CLEANING_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /**
   * Reference measurements for each cleaning kind, for display and for callers
   * without a weighed sponge.
   */
  export const REFERENCE: Readonly<{
    cloth: Readonly<Record<string, never>>;
    sponge: Readonly<Record<"mass", number>>;
  }> = {
    cloth: {},
    sponge: { mass: 0.012 },
  };

  /**
   * The sizes and the mass of each kind where a part's author states none, metres and
   * kilograms: out of the ranges in {@link BANDS}, and the {@link REFERENCE} mass.
   */
  export const SIZES: Readonly<Record<Kind, Readonly<Record<Dimension, number>>>> = {
    cloth: {
      width: CLEANING_BANDS.cloth.width.maximum,
      length: CLEANING_BANDS.cloth.length.maximum,
      thickness: CLEANING_BANDS.cloth.thickness.value,
      mass: CLEANING_BANDS.cloth.mass.value,
    },
    sponge: {
      width: CLEANING_BANDS.sponge.width.value,
      length: CLEANING_BANDS.sponge.length.value,
      thickness: 0.65 * AutoMovieArchetypeUnits.INCH,
      mass: REFERENCE.sponge.mass,
    },
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Kind, sizes and mass of a thing that wipes. */
  export type IPartParams = IPartSizes & (
    | { readonly kind?: "cloth"; readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source"> }
    | { readonly kind: "sponge"; readonly squeeze?: IAutoMovieModelYieldSqueeze }
  );

  /** Unloaded dimensions of the folded cloth or sponge. */
  export interface IPartSizes {
    /** Its size along `X`, metres. */
    readonly width?: PartMeasure;

    /** Its size along `Z`, metres. */
    readonly length?: PartMeasure;

    /** Its height as it lies, metres. */
    readonly thickness?: PartMeasure;

    /** Mass, kilograms. Absent, the sizes of {@link SIZES} have their own and any others weigh by their matter. */
    readonly kg?: number;

    /** Its color, as `#rrggbb`; that of its matter when absent. */
    readonly color?: string;
  }

  /**
   * Declare a folded cloth or a sponge lying on the origin.
   *
   * It has `grip` on its upper side and `face`, its underside, which wipes.
   *
   * @param params What differs from the kind's sizes.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCleaningPart(params, SIZES);
  }
}

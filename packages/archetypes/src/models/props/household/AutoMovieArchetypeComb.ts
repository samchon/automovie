import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { COMB_COLORS } from "../../../internal/handheld-accessories/COMB_COLORS";
import { GROOMING_PROP_DRAW_UNITS } from "../../../internal/handheld-accessories/GROOMING_PROP_DRAW_UNITS";
import type { GroomingPropDrawDimension } from "../../../internal/handheld-accessories/GroomingPropDrawDimension";
import { createCombArchetype } from "../../../internal/handheld-accessories/createCombArchetype";
import { declareCombPart } from "../../../internal/household-parts/declareCombPart";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Constructs a pocket comb with a sideways spine grip and downward working
 * edge.
 */
export namespace AutoMovieArchetypeComb {
  /**
   * Build a pocket comb with its length along model `+Z`.
   *
   * The teeth hang below the spine, one at each end and between them as many as
   * leave at least `toothGap` open. The grip faces `+X` and the teeth's `face`
   * points down along `-Y`. A tooth size that is not stated takes its share of
   * the width or the thickness.
   *
   * @param params Source and specimen measurements in metres, kilograms and degrees.
   * @param seed Optional stream for catalogue choices and tube length.
   * @returns The model declaration with grip and working contacts.
   */
  export function create(
    params: AutoMovieArchetypeComb.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeComb.Affordance,
    GroomingPropDrawDimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createCombArchetype(physical, seed),
      detail,
      FITTING_DETAILS.comb,
    );
  }

  /** Lateral `grip` along the spine and downward `face` along the teeth. */
  export type Affordance = "face" | "grip";

  /**
   * Metre-valued length along Z, height as `width` and thickness along X, and
   * of a tooth its `toothHeight`, `toothWidth` along Z, least `toothGap` to the
   * next one and `toothThickness`. Mass is in kilograms.
   */
  export type Dimension =
    | "length"
    | "width"
    | "thickness"
    | "toothHeight"
    | "toothWidth"
    | "toothGap"
    | "toothThickness"
    | "mass";
  /** What of a comb has a colour of its own. */
  export type Colored = keyof typeof COMB_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = COMB_COLORS;

  /** Measured inputs for the selected specimen. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    length: number;
    width: number;
    thickness: number;
    mass: number;
    toothHeight?: number;
    toothWidth?: number;
    toothGap?: number;
    toothThickness?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Metres for lengths, kilograms for the mass and degrees for a turn. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    GROOMING_PROP_DRAW_UNITS;

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured comb.
   */
  export const REFERENCE: Readonly<
    Pick<IParams, "length" | "width" | "thickness" | "mass">
  > = {
    length: 0.133,
    width: 0.026,
    thickness: 0.0035,
    mass: 0.015,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, teeth and mass of a comb. */
  export interface IPartParams {
    /** Its size along `Z`, metres. */
    readonly length?: PartMeasure;

    /** Its height over the teeth and the spine, metres. */
    readonly width?: PartMeasure;

    /** Thickness of the spine, metres. */
    readonly thickness?: PartMeasure;

    /** Height of the teeth, metres; an estimated share of the width when absent. */
    readonly toothHeight?: PartMeasure;

    /** Thickness of the teeth, metres; an estimated share of the spine's when absent. */
    readonly toothThickness?: PartMeasure;

    /** How many teeth it has, from one end to the other; an estimated 38 when absent. */
    readonly teeth?: number;

    /** Width of a gap by that of a tooth; an estimated two thirds when absent. */
    readonly toothGap?: number;

    /** Mass, kilograms. Absent, the {@link REFERENCE} has its own and any other comb weighs by its plastic. */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a pocket comb standing on its teeth, its length from the origin along `+Z`.
   *
   * It has `grip` on the spine's `+X` side and `face` along the ends of the teeth.
   *
   * @param params What differs from the reference.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCombPart(params, REFERENCE);
  }
}

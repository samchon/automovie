import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareWeightPlatePart } from "../../internal/gym-parts/declareWeightPlatePart";
import { STRENGTH_DRESSES } from "../../internal/strength-equipment/STRENGTH_DRESSES";
import { WEIGHT_PLATE_COLOR } from "../../internal/strength-equipment/WEIGHT_PLATE_COLOR";
import { WEIGHT_PLATE_UNITS } from "../../internal/strength-equipment/WEIGHT_PLATE_UNITS";
import { createWeightPlate } from "../../internal/strength-equipment/createWeightPlate";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeSleeve } from "./AutoMovieArchetypeSleeve";

/** A loose weight plate, for a bar's sleeve or for the hands. */
export namespace AutoMovieArchetypeWeightPlate {
  /**
   * Declares one plate of any size, bumper or iron, with or without openings.
   *
   * It stands on its rim over the origin, its axis along `Z`. To load a bar, set
   * `bore` on the bar's `leftSleeveMount` or `rightSleeveMount`; the next plate goes on
   * this one's `next`. The plate is the same from either face, so one
   * declaration loads both ends of a bar.
   *
   * Use `detail: "high"` for a raised rim and hub round a sunk face and an eased bore.
   *
   * @param params The plate's own measures and material.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeWeightPlate.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWeightPlate.Affordance,
    AutoMovieArchetypeWeightPlate.Dimension
  > {
    const { detail, ...plate } = params;
    return dressModel(
      createWeightPlate(plate, seed),
      detail,
      STRENGTH_DRESSES.weightPlate,
    );
  }

  /**
   * The affordance ids:
   *
   * - `bore`: the hole where the back face lies, `+Y` through the plate toward
   *   `+Z`. A sleeve's site plugs in here.
   * - `next`: the hole where the front face lies, turned the same way, for the
   *   `bore` of the plate that follows.
   * - `frontFace`, `backFace`: the flat faces, held against the chest, hips or back.
   * - `leftRimEdge`, `rightRimEdge`: the rim at `+X` and `-X`, a hand on each side.
   * - `topRimEdge`: the top of the rim, pinched between fingers and thumb.
   * - `leftMouth`, `rightMouth`: with `openings`, the piece of rim outside
   *   each one, which the fingers hook through it.
   */
  export type Affordance =
    | "bore" | "next" | "frontFace" | "backFace"
    | "leftRimEdge" | "rightRimEdge" | "topRimEdge"
    | "leftMouth" | "rightMouth";

  /**
   * The plate's dimensions, metres unless stated:
   *
   * - `diameter`, `thickness`, `bore`: the rim's, the plate's and the hole's.
   * - `mass`: kilograms.
   * - `openingInner`, `openingOuter`, `openingSpan`, `openingRise`: an opening's,
   *   as `IOpenings` states them.
   */
  export type Dimension =
    | "diameter" | "thickness" | "bore" | "mass"
    | "openingInner" | "openingOuter" | "openingSpan" | "openingRise";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = WEIGHT_PLATE_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /** The authored color of a weight plate. */
  export const COLOR: string = WEIGHT_PLATE_COLOR;

  /** One plate, weighed and measured. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `weightPlate` when absent. */
    id?: string;

    /** Across the rim, metres. */
    diameter: number;

    /** Between the two faces, metres. */
    thickness: number;

    /** Across the hole, metres. */
    bore: number;

    /** Kilograms. */
    mass: number;

    /** What the plate is made of outside. */
    material: "iron" | "steel" | "rubber" | "plastic";

    /** Flat sRGB swatch; near black when absent. */
    color?: string;

    /** Two openings for the fingers; none when absent. */
    openings?: IOpenings;
  }

  /** Two equal openings, one on each side of the hole. */
  export interface IOpenings {
    /** From the plate's axis to the near edge of an opening, metres. */
    inner: number;

    /** From the plate's axis to its far edge, metres. */
    outer: number;

    /** Angle an opening takes round the axis, degrees. */
    span: number;

    /** Angle of its middle above level, degrees. */
    rise: number;
  }

  /** Reference competition plate measurements in metres and kilograms. */
  export const REFERENCE = {
    diameter: 0.45,
    thickness: 0.058,
    bore: 0.0505,
    mass: 25,
    material: "rubber",
    color: "#b3262e",
  } as const;

  /** A plate that is one part, metres, degrees and kilograms. */
  export interface IPartParams extends AutoMovieArchetypeSleeve.IFitting {
    /** Across the rim. */
    readonly diameter?: PartMeasure;

    /** Between the two faces. */
    readonly thickness?: PartMeasure;

    /** Across the hole. */
    readonly bore?: PartMeasure;

    /** Across the sleeve that it goes on, which the next plate meets too; 50 mm when absent. */
    readonly sleeveDiameter?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;

    /** `#rrggbb`; {@link COLOR} when absent. */
    readonly color?: string;

    /** Two openings for the fingers; none when absent. */
    readonly openings?: Readonly<Record<keyof IOpenings, PartMeasure>>;
  }

  /**
   * Declare a plate as one part that stands on its rim at `base`, its axis along `Z`.
   *
   * The sites are those of the plate that {@link create} makes. A plate on a sleeve is
   * installed by its port `bore`, and leaves `next` for the one after it.
   *
   * @param params The sizes and the weight; those of {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareWeightPlatePart(params);
  }
}

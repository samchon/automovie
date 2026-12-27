import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { CUTLERY_DRESSES } from "../../../internal/hand-tool-geometry/CUTLERY_DRESSES";
import { HAND_TOOL_DRAW_MODELS } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_MODELS";
import { HAND_TOOL_DRAW_UNITS } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_UNITS";
import type { HandToolDrawDimension } from "../../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { HandToolDrawFigures } from "../../../internal/hand-tool-geometry/HandToolDrawFigures";
import type { IHandToolDrawParams } from "../../../internal/hand-tool-geometry/IHandToolDrawParams";
import { TABLE_KNIFE_COLORS } from "../../../internal/hand-tool-geometry/TABLE_KNIFE_COLORS";
import { createTableKnifeArchetype } from "../../../internal/hand-tool-geometry/createTableKnifeArchetype";
import { detailTableKnife } from "../../../internal/hand-tool-geometry/detailTableKnife";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Constructs a table knife proxy with a precision grip and a food-side edge
 * contact.
 */
export namespace AutoMovieArchetypeTableKnife {
  /**
   * Build a table knife with its butt at the origin and blade toward `+Y`.
   *
   * @param params Source location and measured inputs for this specimen.
   * @param seed Select omitted catalogue values where available.
   * @returns A model declaration with the working face and grip.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeTableKnife.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTableKnife.Affordance,
    HandToolDrawDimension
  > {
    return dressModel(
      createTableKnifeArchetype(params, seed),
      detail,
      CUTLERY_DRESSES.knife,
      detailTableKnife,
    );
  }

  /**
   * The precision handle `grip`, the middle `face` of the positive-Z edge and its
   * `tip`, where the straight edge ends and curves round to the back.
   */
  export type Affordance = "face" | "grip" | "tip";

  /**
   * Length and blade length follow Y. Blade width spans Z from spine to edge.
   * The handle diameter and blade measurements use metres and the model's mass
   * uses kilograms. A size the author states takes the place of the model's.
   */
  export type Dimension =
    | "blade"
    | "bladeWidth"
    | "bladeThickness"
    | "gripDiameter"
    | "gripLength"
    | "length"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HAND_TOOL_DRAW_UNITS;

  /** The read table knives. */
  export type Model = keyof typeof HAND_TOOL_DRAW_MODELS.knife;

  /** The figures of each read table knife. */
  export const MODELS: Readonly<Record<Model, HandToolDrawFigures>> =
    HAND_TOOL_DRAW_MODELS.knife;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(HAND_TOOL_DRAW_MODELS.knife),
  } as const;

  /**
   * The parts that have a color of their own:
   *
   * - `blade`: the blade.
   * - `handle`: the handle.
   */
  export type Colored = "blade" | "handle";

  /** The authored colors of a table knife whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TABLE_KNIFE_COLORS;

  /** The scene id, the dimensions to fix, the forms and the colors. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Omit<Extract<IHandToolDrawParams, { kind: "knife" }>, "kind"> & {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /**
   * Reference handle grip diameter in metres, for display and for callers
   * without a measured table knife handle.
   */
  export const REFERENCE: Readonly<Record<"gripDiameter", number>> = {
    gripDiameter: 0.0095,
  };
}

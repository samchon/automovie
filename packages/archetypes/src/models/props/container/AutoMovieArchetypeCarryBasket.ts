import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { declareCarryBasketPart } from "../../../internal/container-parts/declareCarryBasketPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import type { IObjectPart } from "../../../internal/object-parts/IObjectPart";
import { BASKET_COLOR } from "../../../internal/tableware-geometry/BASKET_COLOR";
import { BASKET_MODELS } from "../../../internal/tableware-geometry/BASKET_MODELS";
import { BASKET_UNITS } from "../../../internal/tableware-geometry/BASKET_UNITS";
import { TRAY_DRESS } from "../../../internal/tableware-geometry/TRAY_DRESS";
import { createCarryBasketArchetype } from "../../../internal/tableware-geometry/createCarryBasketArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Constructs a carry basket with an inner floor, closed walls and a carrying bar
 * that folds down.
 */
export namespace AutoMovieArchetypeCarryBasket {
  /**
   * Build the selected carry basket with its base at model Y zero.
   *
   * The `inside` rectangle lies on the floor below the walls. The `grip` bar
   * runs along Z above the rim at the authored `clearance` and turns down toward
   * `-X` about the hinge `fold`. Its posts stand outside the walls.
   *
   * @param params Source location, scene ID, catalogue size or the author's own
   *   outside, material, and authored mass, wall thickness, grip diameter,
   *   handle clearance and fold.
   * @param seed Numeric seed for an omitted model choice.
   * @returns The carry basket model declaration.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeCarryBasket.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCarryBasket.Affordance,
    AutoMovieArchetypeCarryBasket.Dimension
  > {
    return dressModel(
      createCarryBasketArchetype(params, seed),
      detail,
      TRAY_DRESS,
    );
  }

  /**
   * The two recorded basket bodies, `risatorp25` and `risatorp42` by their
   * width in centimetres. With `specimen` the author states width, depth and
   * height.
   */
  export type Model = keyof typeof BASKET_MODELS | "specimen";

  /**
   * Outer body width, depth, rim height, wall thickness, handle diameter and
   * handle clearance in metres, the handle's fold in degrees, 80 when absent, and
   * mass in kilograms.
   */
  export type Dimension =
    | "depth"
    | "height"
    | "wall"
    | "grip"
    | "clearance"
    | "fold"
    | "mass"
    | "width";

  /**
   * Supported inner `inside` floor, raised `grip` along model Z and the hinge
   * `fold` that lets the handle down, upright at zero.
   */
  export type Affordance = "grip" | "inside" | "fold";

  /** The authored color of a carrying basket. */
  export const COLOR: string = BASKET_COLOR;

  /** Source location, model and authored sizes. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `tray` when absent. */
    id?: string;

    /**
     * One of {@link MODELS}, or `specimen` for the author's own width, depth and
     * height; drawn from the seed when absent.
     */
    model?: Model;

    /** What it is made of; `composite` when absent. */
    material?: AutoMovieModelMaterial;

    /** Color of the basket and its bar, as `#rrggbb`; an authored one when absent. */
    color?: string;
  }

  /** The sizes read of a model, by dimension. */
  export type Figures = Readonly<
    Partial<Record<"width" | "depth" | "height", number>>
  >;

  /** The outside of each read basket. */
  export const MODELS: Readonly<Record<Exclude<Model, "specimen">, Figures>> =
    BASKET_MODELS;

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BASKET_UNITS;

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Exclude<Model, "specimen">>({
      risatorp25: true,
      risatorp42: true,
    }),
  } as const;

  /**
   * Reference wall, handle and mass measurements for a catalogued carry basket
   * when no specimen is measured: 12 mm wall, 25 mm handle bar, 120 mm handle
   * clearance and 0.55 kg mass. Pass them explicitly to `create`; they remain
   * required inputs, not defaults.
   */
  export const REFERENCE: Readonly<
    Record<"mass" | "wall" | "grip" | "clearance", number>
  > = {
    mass: 0.55,
    wall: 0.012,
    grip: 0.025,
    clearance: 0.12,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Model, sizes, matter and mass of a basket. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /**
     * The recorded body that gives the sizes its author leaves out; `risatorp25` when absent.
     * The wall and the handle are those of {@link REFERENCE}.
     */
    readonly model?: Model;

    /** Matter of the body; a steel mesh when absent. */
    readonly matter?: IObjectPart.Matter;

    /**
     * Mass, kilograms. Absent, the default basket has the mass of {@link REFERENCE} and any
     * other one weighs by its walls.
     */
    readonly kg?: number;
  }

  /**
   * Declare an open basket standing on the origin.
   *
   * The control `fold` turns the handle down toward `-X` from upright at 0, and `grip` goes along.
   * It has `rest`, `inside` and `mouth`.
   *
   * @param params What differs from the recorded basket.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCarryBasketPart(params, REFERENCE);
  }
}

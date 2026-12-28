import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareServingTrayPart } from "../../../internal/household-parts/declareServingTrayPart";
import type { IObjectPart } from "../../../internal/object-parts/IObjectPart";
import { TRAY_COLOR } from "../../../internal/tableware-geometry/TRAY_COLOR";
import { TRAY_DRESS } from "../../../internal/tableware-geometry/TRAY_DRESS";
import { TRAY_MODELS } from "../../../internal/tableware-geometry/TRAY_MODELS";
import { TRAY_UNITS } from "../../../internal/tableware-geometry/TRAY_UNITS";
import { createServingTrayArchetype } from "../../../internal/tableware-geometry/createServingTrayArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A low tray that carries glasses and dishes. */
export namespace AutoMovieArchetypeServingTray {
  /**
   * A low serving tray with a real floor and side grips at its short ends, a
   * flat-hand hold under its centre and a glass socket on its floor.
   *
   * @param params Source location, scene id, model choice or the author's own
   *   outside, material, and authored mass and wall thickness.
   * @param seed Draws an omitted model choice.
   * @returns The serving tray model declaration.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeServingTray.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeServingTray.Affordance,
    AutoMovieArchetypeServingTray.Dimension
  > {
    return dressModel(
      createServingTrayArchetype(params, seed),
      detail,
      TRAY_DRESS,
    );
  }

  /**
   * IKEA's serving trays read, each fixing its outside size:
   *
   * - `smorling`: SMÖRLING, 0.36 by 0.2 m and 3 cm tall.
   * - `grilltider`: GRILLTIDER, 0.4 by 0.3 m and 2 cm tall.
   * - `smula`: SMULA, 0.52 by 0.35 m and 3 cm tall.
   *
   * With `specimen` the author states width, depth and height.
   */
  export type Model = keyof typeof TRAY_MODELS | "specimen";

  /** Outer width, depth, height and wall thickness in metres, mass in kg. */
  export type Dimension = "depth" | "height" | "wall" | "mass" | "width";

  /**
   * The affordance ids:
   *
   * - `inside`: the floor inside, facing up.
   * - `leftGrip`, `rightGrip`: the short end rims at `+X` and `-X`, taken from
   *   outside.
   * - `push`: the flat hand's hold under the floor's centre.
   * - `rest`: a socket on the floor's centre, where a glass stands.
   */
  export type Affordance =
    | "inside"
    | "leftGrip"
    | "rightGrip"
    | "push"
    | "rest";

  /** The authored color of a serving tray. */
  export const COLOR: string = TRAY_COLOR;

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

    /** Color of its walls and floor, as `#rrggbb`; an authored one when absent. */
    color?: string;
  }

  /** The sizes read of a model, by dimension. */
  export type Figures = Readonly<
    Partial<Record<"width" | "depth" | "height", number>>
  >;

  /** The outside of each read tray. */
  export const MODELS: Readonly<Record<Exclude<Model, "specimen">, Figures>> =
    TRAY_MODELS;

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TRAY_UNITS;

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Exclude<Model, "specimen">>({
      smorling: true,
      grilltider: true,
      smula: true,
    }),
  } as const;

  /**
   * Reference wall thickness and mass in metres and kilograms, for display and
   * for callers without a measured serving tray.
   */
  export const REFERENCE: Readonly<Record<"mass" | "wall", number>> = {
    mass: 0.7,
    wall: 0.012,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Model, sizes, matter and mass of a tray. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The read tray that gives the sizes and the matter its author leaves out; `smorling` when absent. */
    readonly model?: Exclude<Model, "specimen">;

    /** What it is made of; that of the read tray when absent. */
    readonly matter?: IObjectPart.Matter;

    /** Mass, kilograms. Absent, a read tray has the {@link REFERENCE} mass and any other one weighs by its matter. */
    readonly kg?: number;

    /** Its color, as `#rrggbb`; that of its matter when absent. */
    readonly color?: string;
  }

  /**
   * Declare a serving tray lying on the origin, its width along `X`.
   *
   * It has `inside`, `mouth`, `rest` for a glass at the middle, `push`, the underside on a
   * flat hand, and `leftGrip` and `rightGrip` on its end walls.
   *
   * @param params What differs from the read tray.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareServingTrayPart(params, MODELS, REFERENCE);
  }
}

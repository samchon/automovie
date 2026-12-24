import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { TRAY_BANDS } from "../../../internal/tableware-geometry/TRAY_BANDS";
import { TRAY_MODELS } from "../../../internal/tableware-geometry/TRAY_MODELS";
import { TRAY_UNITS } from "../../../internal/tableware-geometry/TRAY_UNITS";
import { createTrayArchetype } from "../../../internal/tableware-geometry/createTrayArchetype";
import { AutoMovieArchetypeCarryBasket } from "../container/AutoMovieArchetypeCarryBasket";
import { AutoMovieArchetypeServingTray } from "./AutoMovieArchetypeServingTray";

/** Replays saved serving trays and carry baskets. */
export namespace AutoMovieArchetypeTray {
  /**
   * Build the serving tray or carry basket selected by a saved recipe.
   *
   * @param params Source location, kind, optional scene id, model and authored
   *   construction dimensions.
   * @param seed Draws omitted catalogue choices.
   * @returns The tray or basket model declaration.
   */
  export function create(
    params: AutoMovieArchetypeTray.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTray.Affordance,
    AutoMovieArchetypeTray.Dimension
  > {
    return createTrayArchetype(params, seed);
  }

  /** Each saved selector's named producer. */
  export interface IProducers {
    /** The named producer for the saved `tray` selector. */
    tray: (
      params: AutoMovieArchetypeServingTray.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeServingTray.Affordance,
      AutoMovieArchetypeTray.Dimension
    >;

    /** The named producer for the saved `basket` selector. */
    basket: (
      params: AutoMovieArchetypeCarryBasket.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCarryBasket.Affordance,
      AutoMovieArchetypeCarryBasket.Dimension
    >;
  }

  /** Resolve the exact named producer for a saved selector on demand. */
  export const PRODUCERS: Readonly<IProducers> = {
    get tray(): IProducers["tray"] {
      return AutoMovieArchetypeServingTray.create;
    },
    get basket(): IProducers["basket"] {
      return AutoMovieArchetypeCarryBasket.create;
    },
  };

  /**
   * The kinds:
   *
   * - `tray`: a low serving tray with end grips.
   * - `basket`: a deep carry basket with an overhead handle.
   */
  export type Kind = "tray" | "basket";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    tray: true,
    basket: true,
  });

  /**
   * The affordance ids:
   *
   * - `inside`: the floor inside, facing up.
   * - `leftHandle`, `rightHandle`: a tray's short end rims at `+X` and `-X`,
   *   taken from outside.
   * - `handle`: a basket's bar over its middle, along `Z`.
   * - `fold`: the hinge that lets a basket's bar down toward `-X`; upright at
   *   zero.
   * - `palm`: a serving tray's flat-hand hold under its floor's centre.
   * - `rest`: a serving tray's socket on its floor's centre, where a glass
   *   stands.
   */
  export type Affordance =
    | "inside"
    | "leftHandle"
    | "rightHandle"
    | "handle"
    | "fold"
    | "palm"
    | "rest";

  /**
   * The tray and basket dimensions, metres unless stated:
   *
   * - `width`: along `X`.
   * - `depth`: along `Z`.
   * - `height`: the walls' top above the base.
   * - `wall`: floor and wall thickness.
   * - `grip`: basket carrying handle diameter.
   * - `clearance`: basket carrying bar height above rim.
   * - `fold`: how far a basket's bar folds down, degrees; 80 when absent.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "width"
    | "depth"
    | "height"
    | "wall"
    | "grip"
    | "clearance"
    | "fold"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TRAY_UNITS;

  /** Source location, kind, model and authored dimensions. */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

    /** Which carrier. */
    kind: K;

    /**
     * The kind's model, or `specimen` for the author's own width, depth and
     * height; drawn from the seed when absent.
     */
    model?: IKindModels[K];

    /** What it is made of; `composite` when absent. */
    material?: AutoMovieModelMaterial;

    /** The model's id, unique in a scene; `tray` when absent. */
    id?: string;
  }

  /** A model's read figures, by dimension. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** IKEA's SMÖRLING, GRILLTIDER and SMULA trays, or the author's own. */
    tray: "specimen" | "smorling" | "grilltider" | "smula";

    /** IKEA's two RISATORP baskets, or the author's own. */
    basket: "specimen" | "risatorp25" | "risatorp42";
  }

  /** The catalogued trays and baskets. */
  export type Model = IKindModels[Kind];

  /** Catalogued outer width, depth and height by kind and model. */
  export const MODELS: Readonly<{
    [K in Kind]: Readonly<
      Record<Exclude<IKindModels[K], "specimen">, Figures>
    >;
  }> = TRAY_MODELS;

  /** Published ranges by kind, of which there are none. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = TRAY_BANDS;
}

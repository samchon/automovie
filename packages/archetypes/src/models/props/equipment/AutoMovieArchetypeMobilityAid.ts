import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { INFUSION_STAND } from "../../../internal/mobility-aid-geometry/INFUSION_STAND";
import { MOBILITY_AID_BANDS } from "../../../internal/mobility-aid-geometry/MOBILITY_AID_BANDS";
import { MOBILITY_AID_MODELS } from "../../../internal/mobility-aid-geometry/MOBILITY_AID_MODELS";
import { MOBILITY_AID_UNITS } from "../../../internal/mobility-aid-geometry/MOBILITY_AID_UNITS";
import { WALKER_HANDLE_HEIGHTS } from "../../../internal/mobility-aid-geometry/WALKER_HANDLE_HEIGHTS";
import { createMobilityAidArchetype } from "../../../internal/mobility-aid-geometry/createMobilityAidArchetype";
import { AutoMovieArchetypeCane } from "./AutoMovieArchetypeCane";
import { AutoMovieArchetypeInfusionStand } from "./AutoMovieArchetypeInfusionStand";
import { AutoMovieArchetypeWalker } from "./AutoMovieArchetypeWalker";

/** Declares any walking aid by its kind, for a recipe that was saved. */
export namespace AutoMovieArchetypeMobilityAid {
  /**
   * Replay a saved mobilityAid variant with the original dimensions, identifier
   * and model choices.
   *
   * @param params Source, model selection and measurements in metres and kilograms.
   * @param seed Stream for open choices and adjustable heights.
   * @returns A model declaration with support and handle sites.
   */
  export function create(
    params: AutoMovieArchetypeMobilityAid.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMobilityAid.Affordance,
    AutoMovieArchetypeMobilityAid.Dimension
  > {
    return createMobilityAidArchetype(params, seed);
  }

  /** Each saved selector's named producer. */
  export interface IProducers {
    /** The named producer for the saved `cane` selector. */
    cane: (
      params: AutoMovieArchetypeCane.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCane.Affordance,
      AutoMovieArchetypeCane.Dimension
    >;

    /** The named producer for the saved `walker` selector. */
    walker: (
      params: AutoMovieArchetypeWalker.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeWalker.Affordance,
      AutoMovieArchetypeWalker.Dimension
    >;

    /** The named producer for the saved `infusionStand` selector. */
    infusionStand: (
      params: AutoMovieArchetypeInfusionStand.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeInfusionStand.Affordance,
      AutoMovieArchetypeInfusionStand.Dimension
    >;
  }

  /** Resolve the exact named producer for a saved selector on demand. */
  export const PRODUCERS: Readonly<IProducers> = {
    get cane(): IProducers["cane"] {
      return AutoMovieArchetypeCane.create;
    },
    get walker(): IProducers["walker"] {
      return AutoMovieArchetypeWalker.create;
    },
    get infusionStand(): IProducers["infusionStand"] {
      return AutoMovieArchetypeInfusionStand.create;
    },
  };

  /**
   * The kinds, each built by its own producer:
   *
   * - `cane`: an offset walking cane, `AutoMovieArchetypeCane`.
   * - `walker`: a walking frame, `AutoMovieArchetypeWalker`.
   * - `infusionStand`: a wheeled infusion stand,
   *   `AutoMovieArchetypeInfusionStand`.
   */
  export type Kind = "cane" | "walker" | "infusionStand";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    cane: true,
    walker: true,
    infusionStand: true,
  });

  /**
   * The infusion stand's read construction, metres and kilograms: its castors'
   * and base legs' diameters, its outer tube's length, its inner tube's
   * diameter, its regulating range, its four hooks and its weighted base's
   * mass, Provita's I-PRE003 / I-PRE013; its five legs are counted in the
   * catalogue's photographs of the stand (pp. 13 and 16), as its text states no
   * count. The shapes of a castor and a hook are estimates.
   */
  export const STAND: Readonly<IStand> = INFUSION_STAND;

  /**
   * The affordance ids:
   *
   * - `grip`: a cane's handle, taken from above.
   * - `leftGrip`, `rightGrip`: a walker's side rails at `+X` and `-X`, taken from
   *   above.
   * - `tip`: the foot on the floor, facing down.
   * - `hook`: an infusion stand's top, with its hooks round it.
   *
   * The joints and the other sites of a walker and an infusion stand are those
   * of {@link AutoMovieArchetypeWalker} and
   * {@link AutoMovieArchetypeInfusionStand}.
   */
  export type Affordance =
    | AutoMovieArchetypeCane.Affordance
    | AutoMovieArchetypeWalker.Affordance
    | AutoMovieArchetypeInfusionStand.Affordance;

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the handle's top above the floor; an infusion stand's top, where
   *   its hooks are.
   * - `diameter`: a cane's shaft, a walker's tube, an infusion stand's outer
   *   tube.
   * - `width`, `depth`: a walker's across `X` and along `Z`; `width` an infusion
   *   stand's base diameter.
   * - `wheelWidth`, `wheelDiameter`: a walker's front wheels.
   * - `handleLength`, `handleDiameter`: a cane's handle.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "height"
    | "diameter"
    | "width"
    | "depth"
    | "mass"
    | "wheelWidth"
    | "wheelDiameter"
    | "handleLength"
    | "handleDiameter";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = MOBILITY_AID_UNITS;

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export type IParams =
    | ({ kind: "cane" } & AutoMovieArchetypeCane.IParams)
    | ({ kind: "walker" } & AutoMovieArchetypeWalker.IParams)
    | ({ kind: "infusionStand" } & AutoMovieArchetypeInfusionStand.IParams);
  /** A model's read figures, by dimension. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** None: a cane has no read models. */
    cane: never;

    /** Drive Medical's adult and junior deluxe folding walkers. */
    walker: keyof typeof MOBILITY_AID_MODELS.walker;

    /** None: an infusion stand has no read models. */
    infusionStand: never;
  }

  /**
   * The walkers read: Drive Medical's deluxe two-button folding walker, adult
   * (10210-1, 10210-4ASM) and junior (10211-4ASM).
   */
  export type Model = IKindModels[Kind];

  /**
   * Each kind's models whole: the adult walker 7.5 lb and
   * the junior 7 lb, the sheet's weights in the order of its item rows
   * (https://shop.drivemedical.com/us/en/products/mobility/walkers/push-button/deluxe-folding-walker-two-button-with-5-wheels/p/10210-1/downloadPdf).
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<Record<IKindModels[K], Figures>>;
  }> = MOBILITY_AID_MODELS;

  /**
   * Each walker model's own handle height range, metres: the sheet's 32 to 39
   * in for the adult and 25 to 32.25 in for the junior.
   */
  export const HANDLE_HEIGHTS: Readonly<
    Partial<Record<Model, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = WALKER_HANDLE_HEIGHTS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = MOBILITY_AID_BANDS;

  /** The infusion stand's measured construction, the shape of `STAND`. */
  export interface IStand {
    /** The number of base legs. */
    legs: number;

    /** Each castor's diameter, metres. */
    castor: number;

    /** Each base leg's diameter, metres. */
    leg: number;

    /** The outer tube's length, metres. */
    outer: number;

    /** The inner tube's diameter, metres. */
    inner: number;

    /** The stand's height with the inner tube pushed in, metres. */
    lowest: number;

    /** The stand's height with the inner tube drawn out, metres. */
    highest: number;

    /** The weighted base's mass, kilograms. */
    base: number;

    /** The number of wire hooks round the top. */
    hooks: number;

    /** The shape of each castor. */
    wheel: ICastorShape;

    /** The shape of each hook. */
    hook: IHookShape;
  }

  /** A castor's wheel in its fork, metres. */
  export interface ICastorShape {
    /** The wheel's width. */
    width: number;

    /** Room between the wheel and the leg over it, where the fork passes. */
    gap: number;

    /** The diameter of the fork's rods and of the axle, which pass through that room. */
    fork: number;

    /** How far the axle trails behind the fork's pin. */
    trail: number;
  }

  /** A wire hook bent up at its end, metres. */
  export interface IHookShape {
    /** How far out from the tube its end stands. */
    reach: number;

    /** How deep its bend lies under the stand's top. */
    drop: number;

    /** The wire's diameter. */
    wire: number;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}

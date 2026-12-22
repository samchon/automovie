import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { PET_BOWL_BANDS } from "../../../internal/pet-bowl/PET_BOWL_BANDS";
import { PET_BOWL_REFERENCE } from "../../../internal/pet-bowl/PET_BOWL_REFERENCE";
import { PET_BOWL_UNITS } from "../../../internal/pet-bowl/PET_BOWL_UNITS";
import { createBowlArchetype } from "../../../internal/pet-bowl/createBowlArchetype";
import { createScoopArchetype } from "../../../internal/pet-bowl/createScoopArchetype";

/** Declares a weighted floor bowl and its companion food scoop. */
export namespace AutoMovieArchetypePetBowl {
  /**
   * Declare a floor bowl or a food scoop, standing on the floor at Y zero.
   *
   * The `bowl` kind is a hollow bowl whose outer wall widens toward a wide
   * base, standing on a separate rubber foot ring; its opening narrows to the
   * rim and its inner wall narrows to a flat floor. The `foodScoop` kind is a
   * hollow open cup with a straight handle reaching along `+Z`.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypePetBowl.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePetBowl.Affordance,
    AutoMovieArchetypePetBowl.Dimension
  > {
    return params.kind === "bowl"
      ? createBowlArchetype(params, seed)
      : createScoopArchetype(params, seed);
  }

  /**
   * The two kinds pet-feeding goods:
   *
   * - `bowl`: a weighted floor bowl on a rubber ring.
   * - `foodScoop`: a cup scoop with a handle.
   */
  export type Kind = "bowl" | "foodScoop";

  /**
   * Places and controls:
   *
   * - `rimGrip`: a bowl's precision grip across the rim wall on its `+Z` side.
   * - `inside`: a bowl's upper inner floor, facing up.
   * - `base`: a bowl's underside, facing down.
   * - `grip`: a scoop's handle grip, taken from above along the `+Z` handle.
   * - `cup`: a scoop's upper inner floor, facing up.
   */
  export type Affordance =
    | "rimGrip"
    | "inside"
    | "base"
    | "grip"
    | "cup";

  /** The weighted bowl's measurements, metres except `mass` in kilograms. */
  export type BowlDimension =
    | "baseDiameter"
    | "rimDiameter"
    | "floorDiameter"
    | "height"
    | "wallThickness"
    | "floorThickness"
    | "footHeight"
    | "mass";

  /** The food scoop's measurements, metres except `mass` in kilograms. */
  export type ScoopDimension =
    | "cupDiameter"
    | "cupBaseDiameter"
    | "cupDepth"
    | "wallThickness"
    | "handleLength"
    | "handleWidth"
    | "handleThickness"
    | "mass";

  /** Every measurement of either kind. */
  export type Dimension = BowlDimension | ScoopDimension;

  /**
   * The bowl's dimensions, metres except `mass` in kilograms:
   *
   * - `baseDiameter`: the outer diameter across the wide base.
   * - `rimDiameter`: the inner diameter of the rim opening.
   * - `floorDiameter`: the flat inner floor diameter.
   * - `height`: the rim top above the floor.
   * - `wallThickness`: the bowl wall's thickness.
   * - `floorThickness`: the bowl's solid floor thickness.
   * - `footHeight`: the rubber foot ring's height.
   * - `mass`: the bowl with its foot ring.
   *
   * The scoop's dimensions, metres except `mass` in kilograms:
   *
   * - `cupDiameter`: the outer diameter at the open rim.
   * - `cupBaseDiameter`: the flat inner floor diameter.
   * - `cupDepth`: the open rim above the floor.
   * - `wallThickness`: the cup wall and floor thickness.
   * - `handleLength`: the handle's reach from the cup wall.
   * - `handleWidth`: the handle bar's width across.
   * - `handleThickness`: the handle bar's thickness.
   * - `mass`: the scoop.
   */
  export type IParams = IBowlParams | IScoopParams;

  /** The weighted floor bowl's parameters. */
  export interface IBowlParams extends Record<BowlDimension, number> {
    /** Selects the floor bowl. */
    kind: "bowl";

    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `petBowl`. */
    id?: string;
  }

  /** The companion food scoop's parameters. */
  export interface IScoopParams extends Record<ScoopDimension, number> {
    /** Selects the food scoop. */
    kind: "foodScoop";

    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `petBowl`. */
    id?: string;
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PET_BOWL_UNITS;

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<
      Kind,
      Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>
    >
  > = PET_BOWL_BANDS;

  /** One authored layout of each kind; no product was measured for it. */
  export interface IReference {
    /** One authored layout of the floor bowl. */
    readonly bowl: Readonly<Record<BowlDimension, number>>;

    /** One authored layout of the food scoop. */
    readonly foodScoop: Readonly<Record<ScoopDimension, number>>;
  }

  /**
   * One authored layout for each kind, for display and for callers without a
   * measured specimen. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = PET_BOWL_REFERENCE;
}

import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareFoodBagPart } from "../../../internal/household-parts/declareFoodBagPart";
import { declareFoodScoopPart } from "../../../internal/household-parts/declareFoodScoopPart";
import { declarePetBowlPart } from "../../../internal/household-parts/declarePetBowlPart";
import { PET_BOWL_BANDS } from "../../../internal/pet-bowl/PET_BOWL_BANDS";
import { PET_BOWL_COLORS } from "../../../internal/pet-bowl/PET_BOWL_COLORS";
import { PET_BOWL_DRESS } from "../../../internal/pet-bowl/PET_BOWL_DRESS";
import { PET_BOWL_REFERENCE } from "../../../internal/pet-bowl/PET_BOWL_REFERENCE";
import { PET_BOWL_UNITS } from "../../../internal/pet-bowl/PET_BOWL_UNITS";
import { createBowlArchetype } from "../../../internal/pet-bowl/createBowlArchetype";
import { createFoodBagArchetype } from "../../../internal/pet-bowl/createFoodBagArchetype";
import { createScoopArchetype } from "../../../internal/pet-bowl/createScoopArchetype";
import { detailPetBowl } from "../../../internal/pet-bowl/detailPetBowl";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypePourVessel } from "../container/AutoMovieArchetypePourVessel";

/** Declares a weighted floor bowl, its food scoop and an open bag of food. */
export namespace AutoMovieArchetypePetBowl {
  /**
   * Declare a floor bowl, a food scoop or a food bag, standing at Y zero.
   *
   * The `bowl` kind is a hollow bowl whose outer wall widens toward a wide
   * base, standing on a separate rubber foot ring; its opening narrows to the
   * rim and its inner wall narrows to a flat floor. The `foodScoop` kind is a
   * hollow open cup with a straight handle reaching along `+Z`. The `foodBag`
   * kind is an open bag of four thin walls with its label on `+Z`, holding dry
   * food up to its `fill`. The food slides level as the bag tilts, as far as its
   * `repose` lets it, and the channel `filling` takes from it as a share of the
   * whole bag. With a `stream` stated, the channel `pouring`, a share of its flow and 0 at
   * rest, lets food fall over the `mouth`.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypePetBowl.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePetBowl.Affordance,
    AutoMovieArchetypePetBowl.Dimension
  > {
    const model = createKind(params, seed);
    // A bag is a film that yields, so it shows nothing more.
    return params.kind === "foodBag"
      ? model
      : dressModel(model, detail, PET_BOWL_DRESS, () =>
          detailPetBowl(model, params.kind),
        );
  }

  /**
   * The three kinds of pet-feeding goods:
   *
   * - `bowl`: a weighted floor bowl on a rubber ring.
   * - `foodScoop`: a cup scoop with a handle.
   * - `foodBag`: an open bag of dry food.
   */
  export type Kind = "bowl" | "foodScoop" | "foodBag";

  /**
   * Places and controls:
   *
   * - `rimGrip`: a bowl's precision grip across the rim wall on its `+Z` side.
   * - `inside`: a bowl's upper inner floor, facing up.
   * - `rest`: a bowl's underside, facing down.
   * - `grip`: a scoop's handle grip, taken from above along the `+Z` handle.
   * - `cup`: a scoop's upper inner floor, facing up.
   * - `bagGrip`: a bag's power grip on its `+X` side, across its depth.
   * - `mouth`: the top edge of a bag's front, over which the food pours.
   * - `foodTop`: the level of the food in a bag, facing up.
   */
  export type Affordance =
    | "rimGrip"
    | "inside"
    | "rest"
    | "grip"
    | "cup"
    | "bagGrip"
    | "mouth"
    | "foodTop";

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

  /** The food bag's measurements, metres except `mass` in kilograms. */
  export type FoodBagDimension =
    | "bagWidth"
    | "bagDepth"
    | "bagHeight"
    | "wallThickness"
    | "fill"
    | "mass";

  /** Every measurement of any kind. */
  export type Dimension = BowlDimension | ScoopDimension | FoodBagDimension;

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
   *
   * The food bag's dimensions, metres except `mass` in kilograms:
   *
   * - `bagWidth`: the bag across its label, along X.
   * - `bagDepth`: the bag from front to back, along Z.
   * - `bagHeight`: the open top above the floor.
   * - `wallThickness`: the film's thickness.
   * - `fill`: the food's depth above the bag's floor.
   * - `mass`: the empty bag. Its food weighs by `foodDensity`.
   */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (IBowlParams | IScoopParams | IFoodBagParams);

  /** The weighted floor bowl's parameters. */
  export interface IBowlParams extends Record<BowlDimension, number> {
    /** Selects the floor bowl. */
    kind: "bowl";

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored<"bowl">, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `petBowl`. */
    id?: string;
  }

  /** The companion food scoop's parameters. */
  export interface IScoopParams extends Record<ScoopDimension, number> {
    /** Selects the food scoop. */
    kind: "foodScoop";

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored<"foodScoop">, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `petBowl`. */
    id?: string;
  }

  /** The open food bag's parameters. */
  export interface IFoodBagParams extends Record<FoodBagDimension, number> {
    /** Selects the food bag. */
    kind: "foodBag";

    /**
     * Density of the food as it lies, kilograms per cubic metre; 400, an
     * estimate for dry food, when absent.
     */
    foodDensity?: number;

    /** Greatest slope at which the food still lies, degrees; 35, an estimate, when absent. */
    repose?: number;

    /**
     * How deep an indenter sank into the food; the food is hard when absent. Food that
     * gives way keeps its form in the bag: it does not slide, nor does its level fall.
     */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /** How the food falls over the `mouth`. Absent, none falls. */
    stream?: AutoMovieArchetypePourVessel.IStream;

    /** The measured film of the bag's walls; rigid when absent. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored<"foodBag">, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `petBowl`. */
    id?: string;
  }

  /**
   * What of a kind has a color of its own: a bowl's `shell` and `foot` ring, a
   * scoop's `cup` and `handle`, a `bag` and its `food`.
   */
  export type Colored<Name extends Kind> = keyof (typeof PET_BOWL_COLORS)[Name];

  function createKind(
    params: AutoMovieArchetypePetBowl.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePetBowl.Affordance,
    AutoMovieArchetypePetBowl.Dimension
  > {
    if (params.kind === "bowl") return createBowlArchetype(params, seed);
    if (params.kind === "foodBag") return createFoodBagArchetype(params, seed);
    return createScoopArchetype(params, seed);
  }

  /** The authored colors of each kind. */
  export const COLORS: {
    readonly [Name in Kind]: Readonly<Record<Colored<Name>, string>>;
  } = PET_BOWL_COLORS;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PET_BOWL_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<
      Kind,
      Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>
    >
  > = PET_BOWL_BANDS;

  /** One layout of each kind. Its sizes are estimates. */
  export interface IReference {
    /** The floor bowl. */
    readonly bowl: Readonly<Record<BowlDimension, number>>;

    /** The food scoop. */
    readonly foodScoop: Readonly<Record<ScoopDimension, number>>;

    /** The food bag. */
    readonly foodBag: Readonly<Record<FoodBagDimension, number>>;
  }

  /**
   * One layout of each kind, for display and for callers without a measured
   * specimen. Its sizes are estimates. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = PET_BOWL_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      bowl: true,
      foodScoop: true,
      foodBag: true,
    }),
  } as const;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes that differ from {@link REFERENCE}, metres, the colors and the mass of a kind. */
  export type IPartSizes<Name extends Kind, Size extends string> = Readonly<
    Partial<Record<Exclude<Size, "mass">, PartMeasure>>
  > & {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored<Name>, string>>>;

    /** Mass, kilograms, that of an empty bag. Absent, the thing of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  };

  /** A floor bowl as a part. */
  export type IBowlPartParams = IPartSizes<"bowl", BowlDimension> & {
    /** Selects the floor bowl, also when absent. */
    readonly kind?: "bowl";
  };

  /** A food scoop as a part. */
  export type IScoopPartParams = IPartSizes<"foodScoop", ScoopDimension> & {
    /** Selects the food scoop. */
    readonly kind: "foodScoop";
  };

  /** A bag of food as a part. */
  export type IFoodBagPartParams = IPartSizes<"foodBag", Exclude<FoodBagDimension, "fill">> &
    Readonly<Pick<IFoodBagParams, "foodDensity" | "repose" | "sheet" | "squeeze">> & {
      /** Selects the food bag. */
      readonly kind: "foodBag";

      /** The share of the bag that the food fills, from 0 to 1. */
      readonly filled?: number;

      /** How the food falls over the `mouth`. Absent, none falls. */
      readonly stream?: AutoMovieArchetypePourVessel.IStream;
    };

  /** What any kind is made of as a part. */
  export type IPartParams = IBowlPartParams | IScoopPartParams | IFoodBagPartParams;

  /**
   * Declare a floor bowl, a food scoop or a bag of food on the origin.
   *
   * Their places are those of {@link Affordance}. The handle of the scoop is level with its rim
   * and reaches along `+Z`. The food in the bag slides level as the bag tilts. The channel
   * `filling` adds a share of the whole bag to it, and with a `stream` the channel `pouring`
   * from 0 to 1 lets it fall over the `mouth`. With a measured `squeeze` the food stays in place.
   *
   * @param params The kind and what differs from {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    switch (params.kind) {
      case undefined:
      case "bowl":
        return declarePetBowlPart(params, REFERENCE.bowl);
      case "foodScoop":
        return declareFoodScoopPart(params, REFERENCE.foodScoop);
      case "foodBag":
        return declareFoodBagPart(params, REFERENCE.foodBag);
    }
  }
}

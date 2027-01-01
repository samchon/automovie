import { PET_BOWL_REFERENCE } from "../../internal/templates/petbowl/PET_BOWL_REFERENCE";
import { PET_BOWL_COLORS } from "../../internal/templates/petbowl/PET_BOWL_COLORS";
import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declarePetBowlPart } from "../../internal/templates/petbowl/declarePetBowlPart";

/** Declares a weighted floor bowl, its food scoop or an open bag of food. */
export namespace AutoMovieArchetypePetBowl {
  /** The three kinds of pet-feeding goods. */
  export type Kind = "bowl" | "foodScoop" | "foodBag";

  /** The public affordances. */
  export type Affordance = "rimGrip" | "inside" | "rest" | "grip" | "cup" | "bagGrip" | "mouth" | "foodTop";

  /** The weighted bowl's measurements. */
  export type BowlDimension = "baseDiameter" | "rimDiameter" | "floorDiameter" | "height" | "wallThickness" | "floorThickness" | "footHeight" | "mass";

  /** The food scoop's measurements. */
  export type ScoopDimension = "cupDiameter" | "cupBaseDiameter" | "cupDepth" | "wallThickness" | "handleLength" | "handleWidth" | "handleThickness" | "mass";

  /** The food bag's measurements. */
  export type FoodBagDimension = "bagWidth" | "bagDepth" | "bagHeight" | "wallThickness" | "fill" | "mass";

  /** Every measurement of any kind. */
  export type Dimension = BowlDimension | ScoopDimension | FoodBagDimension;

  /** The colors of a kind. */
  export type Colored<Name extends Kind> = Name extends "bowl" ? "shell" | "foot" : Name extends "foodScoop" ? "cup" | "handle" : "bag" | "food";

  /** The authored default colors. */
  export const COLORS: { readonly [Name in Kind]: Readonly<Record<Colored<Name>, string>> } = PET_BOWL_COLORS;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    baseDiameter: "m", rimDiameter: "m", floorDiameter: "m", height: "m",
    wallThickness: "m", floorThickness: "m", footHeight: "m",
    cupDiameter: "m", cupBaseDiameter: "m", cupDepth: "m",
    handleLength: "m", handleWidth: "m", handleThickness: "m",
    bagWidth: "m", bagDepth: "m", bagHeight: "m", fill: "m", mass: "kg",
  };

  /** No kind has a measured range. */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = {
    bowl: {}, foodScoop: {}, foodBag: {},
  };

  /** One layout of each kind. */
  export interface IReference {
    readonly bowl: Readonly<Record<BowlDimension, number>>;
    readonly foodScoop: Readonly<Record<ScoopDimension, number>>;
    readonly foodBag: Readonly<Record<FoodBagDimension, number>>;
  }

  /** One layout of each kind for callers without a measured specimen. */
  export const REFERENCE: IReference = PET_BOWL_REFERENCE;

  /** The names a caller may choose from. */
  export const CHOICES = { kind: ["bowl", "foodScoop", "foodBag"] as const } as const;

  /** Compatibility create-style option type. */
  export interface IParams {
    kind: Kind;
    location?: IAutoMovieCompilerLocation;
    id?: string;
    colors?: Readonly<Partial<Record<string, string>>>;
    foodDensity?: number;
    repose?: number;
    squeeze?: IAutoMovieModelYieldSqueeze;
    stream?: Readonly<{ flow: number; speed: number; falls: number }>;
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes that differ from the reference, colours and mass. */
  export type IPartSizes<Name extends Kind, Size extends string> = Readonly<
    Partial<Record<Exclude<Size, "mass">, PartMeasure>>
  > & {
    readonly colors?: Readonly<Partial<Record<Colored<Name>, string>>>;
    readonly kg?: number;
  };

  /** A floor bowl as a part. */
  export type IBowlPartParams = IPartSizes<"bowl", BowlDimension> & { readonly kind?: "bowl" };

  /** A food scoop as a part. */
  export type IScoopPartParams = IPartSizes<"foodScoop", ScoopDimension> & { readonly kind: "foodScoop" };

  /** A bag of food as a part. */
  export type IFoodBagPartParams = IPartSizes<"foodBag", FoodBagDimension> & {
    readonly kind: "foodBag";
    readonly foodDensity?: number;
    readonly repose?: number;
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
    readonly squeeze?: IAutoMovieModelYieldSqueeze;
    readonly filled?: number;
    readonly stream?: Readonly<{ flow: number; speed: number; falls: number }>;
  };

  /** What any kind is made of as a part. */
  export type IPartParams = IBowlPartParams | IScoopPartParams | IFoodBagPartParams;

  /** Declare a floor bowl, food scoop or bag of food on the origin. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePetBowlPart(params);
  }
}

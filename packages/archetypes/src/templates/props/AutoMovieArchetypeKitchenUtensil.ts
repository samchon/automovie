import { KITCHEN_UTENSIL_REFERENCE } from "../../internal/templates/kitchenutensil/KITCHEN_UTENSIL_REFERENCE";
import { KITCHEN_UTENSIL_COLORS } from "../../internal/templates/kitchenutensil/KITCHEN_UTENSIL_COLORS";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareKitchenUtensilPart } from "../../internal/templates/kitchenutensil/declareKitchenUtensilPart";

/** Declares a peeler, grater, rolling pin, spatula, whisk and tongs. */
export namespace AutoMovieArchetypeKitchenUtensil {
  export type Kind = "peeler" | "grater" | "rollingPin" | "spatula" | "whisk" | "tongs";
  export type Affordance = "grip" | "bladeEdge" | "swivel" | "grateFace" | "rest" | "leftGrip" | "rightGrip" | "barrel" | "roll" | "workingFace" | "leftArm" | "rightArm" | "leftTip" | "rightTip" | "tips";
  export type PeelerDimension = "handleLength" | "handleDiameter" | "headLength" | "headWidth" | "bladeDepth" | "mass";
  export type PeelerOpenDimension = "armDiameter" | "bladeThickness" | "slotWidth" | "slotLength" | "bendPlace" | "endLength" | "swivel";
  export type GraterDimension = "width" | "depth" | "height" | "wallThickness" | "holeWidth" | "holeHeight" | "handleRise" | "handleDiameter" | "mass";
  export type GraterOpenDimension = "toothRise" | "toothWidth" | "gripRoom";
  export type RollingPinDimension = "barrelLength" | "barrelDiameter" | "handleLength" | "handleDiameter" | "mass";
  export type RollingPinOpenDimension = "rodDiameter";
  export type SpatulaDimension = "handleLength" | "handleWidth" | "handleThickness" | "neckLength" | "bladeLength" | "bladeWidth" | "bladeThickness" | "mass";
  export type SpatulaOpenDimension = "neckDiameter" | "slotWidth" | "slotLength" | "bladeRoot" | "shoulderLength";
  export type WhiskDimension = "handleLength" | "handleDiameter" | "headLength" | "headWidth" | "wireDiameter" | "mass";
  export type WhiskOpenDimension = "rootWidth";
  export type TongsDimension = "armLength" | "armWidth" | "armThickness" | "openWidth" | "mass";
  export type TongsOpenDimension = "tipLength" | "tipThickness" | "tipHeight" | "bendWidth";
  export type Dimension = PeelerDimension | PeelerOpenDimension | GraterDimension | GraterOpenDimension | RollingPinDimension | RollingPinOpenDimension | SpatulaDimension | SpatulaOpenDimension | WhiskDimension | WhiskOpenDimension | TongsDimension | TongsOpenDimension;
  export interface ITurning { readonly at: number; readonly radius: number }
  export const COLORS = KITCHEN_UTENSIL_COLORS;
  export type Colored = keyof typeof COLORS;

  export const REFERENCE: Readonly<{
    peeler: Readonly<Record<PeelerDimension, number>>;
    grater: Readonly<Record<GraterDimension, number>>;
    rollingPin: Readonly<Record<RollingPinDimension, number>>;
    spatula: Readonly<Record<SpatulaDimension, number>>;
    whisk: Readonly<Record<WhiskDimension, number>>;
    tongs: Readonly<Record<TongsDimension, number>>;
  }> = KITCHEN_UTENSIL_REFERENCE;
  export const CHOICES = { kind: ["peeler", "grater", "rollingPin", "spatula", "whisk", "tongs"] as const } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface ISharedPartParams { readonly colors?: Readonly<Partial<Record<Colored, string>>>; readonly kg?: number }
  export interface IPeelerPartParams extends ISharedPartParams, Readonly<Partial<Record<Exclude<PeelerDimension | PeelerOpenDimension, "mass" | "swivel">, PartMeasure>>> {
    readonly kind?: "peeler";
    readonly swivel?: number;
  }
  export interface IGraterPartParams extends ISharedPartParams, Readonly<Partial<Record<Exclude<GraterDimension, "mass"> | "toothRise" | "toothWidth" | "gripRoom", PartMeasure>>> {
    readonly kind: "grater";
    readonly columns?: number;
    readonly rows?: number;
  }
  export interface IRollingPinPartParams extends ISharedPartParams, Readonly<Partial<Record<Exclude<RollingPinDimension, "mass"> | RollingPinOpenDimension, PartMeasure>>> {
    readonly kind: "rollingPin";
    readonly handle?: readonly [ITurning, ITurning, ...ITurning[]];
  }
  export interface ISpatulaPartParams extends ISharedPartParams, Readonly<Partial<Record<Exclude<SpatulaDimension, "mass"> | SpatulaOpenDimension, PartMeasure>>> {
    readonly kind: "spatula";
    readonly slots?: number;
  }
  export interface IWhiskPartParams extends ISharedPartParams, Readonly<Partial<Record<Exclude<WhiskDimension, "mass"> | WhiskOpenDimension, PartMeasure>>> {
    readonly kind: "whisk";
    readonly loops?: number;
  }
  export interface ITongsPartParams extends ISharedPartParams, Readonly<Partial<Record<Exclude<TongsDimension, "mass"> | TongsOpenDimension, PartMeasure>>> {
    readonly kind: "tongs";
  }
  export type IPartParams = IPeelerPartParams | IGraterPartParams | IRollingPinPartParams | ISpatulaPartParams | IWhiskPartParams | ITongsPartParams;
  /** Declare a kitchen utensil resting on the origin. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareKitchenUtensilPart(params);
  }
}

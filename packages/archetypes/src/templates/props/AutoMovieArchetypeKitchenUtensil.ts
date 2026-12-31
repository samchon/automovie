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
  export const COLORS = { handle: "#2b2f33", steel: "#c5c9ce", blade: "#dfe2e6", wood: "#c79a63" } as const;
  export type Colored = keyof typeof COLORS;
  const ROLLING_PIN_HANDLE: readonly ITurning[] = [{ at: 0, radius: 0.6 }, { at: 0.2, radius: 1 }, { at: 0.85, radius: 1 }, { at: 1, radius: 0.6 }];
  export const REFERENCE: Readonly<{
    peeler: Readonly<Record<PeelerDimension, number>>;
    grater: Readonly<Record<GraterDimension, number>>;
    rollingPin: Readonly<Record<RollingPinDimension, number>>;
    spatula: Readonly<Record<SpatulaDimension, number>>;
    whisk: Readonly<Record<WhiskDimension, number>>;
    tongs: Readonly<Record<TongsDimension, number>>;
  }> = {
    peeler: { handleLength: 0.11, handleDiameter: 0.022, headLength: 0.05, headWidth: 0.06, bladeDepth: 0.008, mass: 0.06 },
    grater: { width: 0.11, depth: 0.08, height: 0.22, wallThickness: 0.0012, holeWidth: 0.012, holeHeight: 0.018, handleRise: 0.05, handleDiameter: 0.016, mass: 0.3 },
    rollingPin: { barrelLength: 0.25, barrelDiameter: 0.06, handleLength: 0.11, handleDiameter: 0.03, mass: 0.7 },
    spatula: { handleLength: 0.14, handleWidth: 0.026, handleThickness: 0.012, neckLength: 0.06, bladeLength: 0.1, bladeWidth: 0.075, bladeThickness: 0.0015, mass: 0.09 },
    whisk: { handleLength: 0.12, handleDiameter: 0.024, headLength: 0.16, headWidth: 0.075, wireDiameter: 0.0022, mass: 0.1 },
    tongs: { armLength: 0.25, armWidth: 0.018, armThickness: 0.0016, openWidth: 0.08, mass: 0.11 },
  };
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
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareKitchenUtensilPart(params, REFERENCE, COLORS, ROLLING_PIN_HANDLE);
  }
}

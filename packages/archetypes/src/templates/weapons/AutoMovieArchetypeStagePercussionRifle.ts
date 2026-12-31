import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declarePercussionRiflePart } from "../../internal/templates/weapons/declarePercussionRiflePart";

/** A period percussion rifle with nipple, hammer, ramrod and trigger. */
export namespace AutoMovieArchetypeStagePercussionRifle {
  export type Lock = "nipple" | "hammer" | "cock" | "ramrod";
  export type Affordance =
    | "butt" | "cock" | "foreEnd" | "grip" | "hammer" | "mouth" | "nipple"
    | "ramrod" | "slingFront" | "slingRear" | "trigger" | "triggerFace";
  export type Dimension =
    | "overall" | "barrel" | "depth" | "width" | "mass" | "chamfer" | "radius" | "bore"
    | "plug" | "pull" | "butt" | "handRoom" | "comb" | "density" | "wristRadius"
    | "wristDrop" | "gripDrop" | "gripLength" | "foreWidth" | "foreDrop" | "foreShort"
    | "foreHold" | "foreAt" | "slingBack" | "triggerDrop" | "trigger" | "triggerTravel" | "release";
  export type Colored = "stock" | "steel" | "lock" | "cap";
  export const COLORS: Readonly<Record<Colored, string>> = {
    stock: "#6b4a2f", steel: "#55595f", lock: "#55595f", cap: "#b87333",
  };
  export type ISizes = Readonly<Record<"overall" | "barrel" | "depth" | "width" | "mass", number>>;
  export interface IBuild {
    readonly radius?: PartMeasure;
    readonly bore?: PartMeasure;
    readonly comb?: PartMeasure;
    readonly butt?: PartMeasure;
    readonly triggerTravel?: PartMeasure;
    readonly trigger?: { readonly width?: PartMeasure; readonly height?: PartMeasure; readonly depth?: PartMeasure };
    readonly [key: string]: unknown;
  }
  export interface ILock {
    readonly nipple?: PartMeasure;
    readonly cap?: PartMeasure;
    readonly rod?: PartMeasure;
    readonly cock?: PartMeasure;
    readonly [key: string]: unknown;
  }
  export const SIZES: Readonly<ISizes> = { overall: 1.102, barrel: 0.702, depth: 0.12, width: 0.045, mass: 3.6571 };
  export const BUILD: Readonly<IBuild> = { radius: 0.0137, bore: 0.0114, triggerTravel: 0.006 };
  export const LOCK: Readonly<ILock> = { nipple: 0.003, cap: 0.001, rod: 0.004 };
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly length?: PartMeasure;
    readonly barrel?: PartMeasure;
    readonly depth?: PartMeasure;
    readonly width?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly cap?: boolean;
    readonly build?: Readonly<Partial<IBuild>>;
    readonly lock?: Readonly<Partial<ILock>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a percussion rifle with its hammer, nipple, ramrod and trigger places. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePercussionRiflePart(params);
  }
}

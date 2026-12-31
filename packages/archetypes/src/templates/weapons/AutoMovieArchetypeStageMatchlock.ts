import type { IAutoMovieModelDeclaration, IAutoMovieModelLine, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareMatchlockPart } from "../../internal/templates/weapons/declareMatchlockPart";

/** A period matchlock gun with pan, serpentine, match and trigger. */
export namespace AutoMovieArchetypeStageMatchlock {
  export type Lock = "pan" | "serpentine" | "match" | "cock" | "jaw";
  export type Affordance =
    | "butt" | "cock" | "foreEnd" | "grip" | "jaw" | "match" | "mouth" | "pan"
    | "serpentine" | "slingFront" | "slingRear" | "trigger" | "triggerFace";
  export type Dimension =
    | "overall" | "barrel" | "depth" | "width" | "mass" | "chamfer" | "radius" | "bore"
    | "plug" | "pull" | "butt" | "handRoom" | "comb" | "density" | "wristRadius"
    | "wristDrop" | "gripDrop" | "gripLength" | "foreWidth" | "foreDrop" | "foreShort"
    | "foreHold" | "foreAt" | "slingBack" | "triggerDrop" | "trigger" | "triggerTravel" | "release";
  export type Colored = "stock" | "steel" | "lock" | "cord";
  export const COLORS: Readonly<Record<Colored, string>> = {
    stock: "#6b4a2f", steel: "#55595f", lock: "#55595f", cord: "#3b2a1e",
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
    readonly pan?: { readonly width?: PartMeasure; readonly height?: PartMeasure; readonly depth?: PartMeasure };
    readonly panSide?: PartMeasure;
    readonly panAhead?: PartMeasure;
    readonly panRise?: PartMeasure;
    readonly side?: PartMeasure;
    readonly behind?: PartMeasure;
    readonly serpentine?: PartMeasure;
    readonly cord?: PartMeasure;
    readonly tail?: PartMeasure;
    readonly sag?: PartMeasure;
    readonly cock?: PartMeasure;
    readonly matter?: IAutoMovieModelLine.IMatter;
    readonly [key: string]: unknown;
  }
  export const SIZES: Readonly<ISizes> = { overall: 1.14, barrel: 0.811, depth: 0.142, width: 0.071, mass: 4.5 };
  export const BUILD: Readonly<IBuild> = { radius: 0.013, bore: 0.016, triggerTravel: 0.006 };
  export const LOCK: Readonly<ILock> = { pan: { width: 0.02, height: 0.008, depth: 0.03 } };
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly length?: PartMeasure;
    readonly barrel?: PartMeasure;
    readonly depth?: PartMeasure;
    readonly width?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly build?: Readonly<Partial<IBuild>>;
    readonly lock?: Readonly<Partial<ILock>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a matchlock gun with its pan, serpentine, match and trigger places. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareMatchlockPart(params);
  }
}

import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareGarmentStoragePart } from "../../internal/templates/garment-storage/declareGarmentStoragePart";

/** Clothes hangers and garment racks. */
export namespace AutoMovieArchetypeGarmentStorage {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;
  export type Kind = "clothesHanger" | "garmentRack";
  export type Dimension = "width" | "height" | "thickness" | "stock" | "shoulderStock" | "hookHeight" | "hookWire" | "hookRadius" | "depth" | "postDiameter" | "railDiameter" | "lowerRailHeight" | "mass";
  export type Affordance = "hook" | "leftShoulder" | "rightShoulder" | "trouserBar" | "rail" | "leftPost" | "rightPost";
  export interface IArmSection { readonly out: number; readonly fall: number; readonly joint: number; readonly tip: number; }
  export interface IHangerBuild { readonly arm: readonly IArmSection[]; readonly support: number; readonly flat: { readonly across: number; readonly up: number }; }
  export interface IPartParams {
    readonly kind?: Kind;
    readonly width?: Measure;
    readonly height?: Measure;
    readonly thickness?: Measure;
    readonly stock?: Measure;
    readonly shoulderStock?: Measure;
    readonly hookHeight?: Measure;
    readonly hookWire?: Measure;
    readonly hookRadius?: Measure;
    readonly depth?: Measure;
    readonly postDiameter?: Measure;
    readonly railDiameter?: Measure;
    readonly lowerRailHeight?: Measure;
    readonly mass?: number;
    readonly build?: Partial<IHangerBuild>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export const BUILD = {
    arm: [
      { out: 0, fall: 0, joint: 1, tip: 0 }, { out: 0.2, fall: 0.08, joint: 0.86, tip: 0.14 },
      { out: 0.4, fall: 0.24, joint: 0.71, tip: 0.29 }, { out: 0.6, fall: 0.46, joint: 0.5, tip: 0.5 },
      { out: 0.8, fall: 0.72, joint: 0.29, tip: 0.71 }, { out: 0.95, fall: 0.94, joint: 0, tip: 1 },
      { out: 1, fall: 1, joint: 0, tip: 0.6 },
    ],
    support: 2,
    flat: { across: 0.45, up: 0.55 },
  } as const;
  export const REFERENCE = {
    clothesHanger: { width: 0.44, height: 0.23, thickness: 0.014, stock: 0.012, hookHeight: 0.1, hookWire: 0.004, hookRadius: 0.024, mass: 0.13 },
    garmentRack: { width: 1.2, height: 1.6, depth: 0.5, postDiameter: 0.032, railDiameter: 0.025, lowerRailHeight: 0.15, mass: 5 },
  } as const;

  /** Declare a hanger or rack as a part with its named contacts. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareGarmentStoragePart(params, BUILD);
  }
}

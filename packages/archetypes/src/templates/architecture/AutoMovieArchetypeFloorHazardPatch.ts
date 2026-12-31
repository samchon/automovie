import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { FLOOR_HAZARD_PATCH_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeFloorHazardPatch/FLOOR_HAZARD_PATCH_CONSTANTS";
const { FLOOR_HAZARD_REFERENCE, FLOOR_HAZARD_SIGN_BUILD, FLOOR_HAZARD_SIGN_COLORS, FLOOR_HAZARD_UNITS, FLOOR_HAZARD_WATER_LOOKS } = FLOOR_HAZARD_PATCH_CONSTANTS;
import { declareFloorHazardPatchPart } from "../../internal/templates/AutoMovieArchetypeFloorHazardPatch/declareFloorHazardPatchPart";

/** Declares a puddle, wet floor patch or folding wet floor sign. */
export namespace AutoMovieArchetypeFloorHazardPatch {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Water = "puddle" | "wetFloorPatch";
  export type Kind = Water | "wetFloorSign";
  export const KINDS: readonly Kind[] = ["puddle", "wetFloorPatch", "wetFloorSign"];
  export type SignColored = "sign" | "warning";
  export type Affordance = "perimeter" | "center" | "signGrip";

  export interface IPoint {
    readonly x: number;
    readonly z: number;
  }
  export interface IMark {
    readonly x: number;
    readonly y: number;
  }
  export interface IWaterLook {
    readonly color: string;
    readonly opacity: number;
    readonly roughness: number;
  }
  export interface ISignBuild {
    readonly bar: number;
    readonly rod: number;
    readonly rise: number;
    readonly cap: number;
    readonly capDepth: number;
    readonly warning: { readonly outline: readonly IMark[]; readonly hole: readonly IMark[] };
  }

  export const WATER_LOOKS: Readonly<Record<Water, Readonly<IWaterLook>>> = FLOOR_HAZARD_WATER_LOOKS;
  export const SIGN_COLORS: Readonly<Record<SignColored, string>> = FLOOR_HAZARD_SIGN_COLORS;
  export const SIGN_BUILD: Readonly<ISignBuild> = FLOOR_HAZARD_SIGN_BUILD;
  export const UNITS: Readonly<Record<"thickness" | "width" | "height" | "spread" | "panel" | "mass", AutoMovieModelUnit>> = FLOOR_HAZARD_UNITS;
  export const REFERENCE = FLOOR_HAZARD_REFERENCE;
  export const CHOICES = { kind: KINDS } as const;

  export interface IWaterPartParams {
    readonly kind: Water;
    readonly footprint?: readonly IPoint[];
    readonly thickness?: Measure;
    readonly look?: Partial<IWaterLook>;
  }
  export interface ISignPartParams {
    readonly kind: "wetFloorSign";
    readonly width?: Measure;
    readonly height?: Measure;
    readonly spread?: Measure;
    readonly panel?: Measure;
    readonly mass?: Measure;
    readonly build?: Partial<ISignBuild>;
    readonly colors?: Readonly<Partial<Record<SignColored, string>>>;
  }
  export type IWater = IWaterPartParams;
  export type ISign = ISignPartParams;
  export type ISignParams = ISignPartParams;
  export type IPartParams = IWaterPartParams | ISignPartParams;
  export type IInput = IPartParams;

  /** Declare a puddle, wet floor patch or folding wet floor sign as a reusable part. */
  export function part(params: IPartParams = { kind: "puddle" }): IAutoMoviePartAssembly {
    return declareFloorHazardPatchPart(params);
  }
}

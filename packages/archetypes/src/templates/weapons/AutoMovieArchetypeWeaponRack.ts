import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareWeaponRackPart } from "../../../internal/templates/weapons/declareWeaponRackPart";

/** A floor weapon rack with detachable numbered prop slots and rails. */
export namespace AutoMovieArchetypeWeaponRack {
  export type Affordance = `slot${number}` | `rail${number}`;
  export type Dimension = "width" | "depth" | "height" | "base" | "post" | "mass" | "slots";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", depth: "m", height: "m", base: "m", post: "m", mass: "kg", slots: "",
  };
  export type Model = "medievalExtreme" | "gladney";
  export const MODELS = {
    medievalExtreme: { width: 0.66, depth: 0.23, height: 0.84, base: 0.03 },
    gladney: { width: 0.695, depth: 0.22, height: 0.66 },
  } as const;
  export interface IBuild {
    readonly seat: Readonly<{ width: number; depth: number; recess: number }>;
    readonly notch: Readonly<{ width: number; depth: number }>;
    readonly slots: number;
  }
  export const BUILD: Readonly<IBuild> = {
    seat: { width: 0.07, depth: 0.07, recess: 0.01 },
    notch: { width: 0.05, depth: 0.012 },
    slots: 6,
  };
  export const COLOR: string = "#5a3e2b";
  export const BANDS: Readonly<Partial<Record<Dimension, import("@automovie/interface").IAutoMovieModelBand>>> = {};
  export const CHOICES = { model: ["medievalExtreme", "gladney"] as const } as const;
  export const REFERENCE = {
    medievalExtreme: { post: 0.04, mass: 14 },
    gladney: { base: 0.03, post: 0.04, mass: 14 },
  } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly model?: Model;
    readonly width?: PartMeasure;
    readonly depth?: PartMeasure;
    readonly height?: PartMeasure;
    readonly slots?: number;
    readonly kg?: PartMeasure;
    readonly material?: string;
    readonly color?: string;
  }

  /** Declare a weapon rack exposing `slot1..N` and `rail1..N` sites and ports. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWeaponRackPart(params);
  }
}

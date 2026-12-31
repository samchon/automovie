import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareProjectilePart } from "../../../internal/templates/weapons/declareProjectilePart";

/** A ball, shot, grenade, stone, arrow, bolt or cartridge. */
export namespace AutoMovieArchetypeProjectile {
  export type Kind = "ball" | "arrow" | "bolt" | "roundShot" | "grenade" | "cartridge" | "stone";
  export type BallKind = "ball" | "roundShot" | "grenade" | "stone";
  export type ShaftKind = "arrow" | "bolt";
  export interface IBall {
    name: string; material: string; acoustic: string | null; surface: string | null;
    color: string; fuzed: boolean; drag: number | null; restitution: number | null;
  }
  export interface IShaft { name: string; headed: boolean; vanes: number; }
  export const BALLS: Readonly<Record<BallKind, Readonly<IBall>>> = {
    ball: { name: "ball", material: "lead", acoustic: null, surface: null, color: "#6f6f72", fuzed: false, drag: null, restitution: null },
    roundShot: { name: "round shot", material: "iron", acoustic: null, surface: "steel", color: "#6f6f72", fuzed: false, drag: 0.47, restitution: null },
    grenade: { name: "grenade", material: "composite", acoustic: "metal", surface: "steel", color: "#6f6f72", fuzed: true, drag: null, restitution: null },
    stone: { name: "stone", material: "stone", acoustic: null, surface: "stone", color: "#8a8580", fuzed: false, drag: null, restitution: 0.3 },
  };
  export const SHAFTS: Readonly<Record<ShaftKind, Readonly<IShaft>>> = {
    arrow: { name: "arrow", headed: false, vanes: 3 },
    bolt: { name: "bolt", headed: true, vanes: 2 },
  };
  export const KINDS: readonly Kind[] = ["ball", "arrow", "bolt", "roundShot", "grenade", "cartridge", "stone"];
  export const FLIGHT = { sphere: 0.47, ground: 0.3 } as const;
  export const MODELS = {
    arrow: { westminster: { diameter: 0.011, mass: 0.05 }, az472: { mass: 0.0625 } },
    bolt: { nmm11461: { length: 0.36, head: 0.077, diameter: 0.0136 }, met33754: { length: 0.437, head: 0.066, headWidth: 0.019, mass: 0.074 } },
    roundShot: {
      sixPounder: { diameter: 0.09093, mass: 2.767 },
      twelvePounder: { diameter: 0.1148, mass: 5.5792 },
    },
  } as const;
  export type Affordance = "body" | "shaftGrip" | "nock" | "nockGrip" | "tip" | "grip" | "end";
  export type Dimension =
    | "diameter" | "length" | "head" | "headWidth" | "headMass" | FeatherDimension | "pinch"
    | "fuzeRadius" | "gravity" | "mass" | "dragCoefficient" | "restitution";
  export type FeatherDimension = "featherLength" | "featherHeight" | "featherPlace" | "featherThickness" | "featherMass";
  export interface IFletching {
    count?: number; length: number; height: number; place: number; thickness?: number; mass: number;
  }
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    diameter: "m", length: "m", head: "m", headWidth: "m", headMass: "kg",
    featherLength: "m", featherHeight: "m", featherPlace: "m", featherThickness: "m", featherMass: "kg",
    pinch: "m", fuzeRadius: "m", gravity: "", mass: "kg", dragCoefficient: "", restitution: "",
  };
  export const BANDS = { ball: {}, arrow: {}, bolt: {}, roundShot: {}, grenade: {}, cartridge: {}, stone: {} } as const;
  export interface IFlight { sphere: number; ground: number; }
  export type Colored = "shaft" | "head" | "vanes" | "ball" | "fuze" | "paper";
  export const COLORS: Readonly<Record<Exclude<Colored, "ball">, string>> = {
    shaft: "#b98d5b", head: "#55595f", vanes: "#d8d5cc", fuze: "#3f4a3a", paper: "#d8cfb8",
  };
  export const CHOICES = { kind: KINDS } as const;
  export const REFERENCE = {
    ball: { diameter: 0.0176, mass: 0.0324 },
    arrow: { model: "westminster", pinch: 0.03, dragCoefficient: 1.5 },
    bolt: { model: "nmm11461", headWidth: 0.014, mass: 0.068, pinch: 0.03 },
    roundShot: { model: "sixPounder" },
    grenade: { fuzeRadius: 0.015 },
    cartridge: { diameter: 0.0165 },
    stone: {},
  } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type CastKind = Exclude<BallKind, "stone">;
  export interface IPartParams {
    readonly kind?: Kind;
    readonly model?: string;
    readonly diameter?: PartMeasure;
    readonly length?: PartMeasure;
    readonly head?: PartMeasure;
    readonly headWidth?: PartMeasure;
    readonly headKg?: PartMeasure;
    readonly headMass?: PartMeasure;
    readonly pinch?: PartMeasure;
    readonly fuzeRadius?: PartMeasure;
    readonly gravity?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly fletching?: Readonly<IFletching>;
    readonly matter?: string;
    readonly material?: string;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a projectile ball, shot, stone, shaft or cartridge with its places. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareProjectilePart(params);
  }
}

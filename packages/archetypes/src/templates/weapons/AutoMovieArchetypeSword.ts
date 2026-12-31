import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareSwordPart } from "../../../internal/templates/weapons/declareSwordPart";

/** A sword, sabre, katana, rapier, dagger or knife with its blade and hilt places. */
export namespace AutoMovieArchetypeSword {
  export type Kind = "longsword" | "armingSword" | "sabre" | "katana" | "rapier" | "dagger" | "knife";
  export const KINDS: readonly Kind[] = ["longsword", "armingSword", "sabre", "katana", "rapier", "dagger", "knife"];
  export const NAMES: Readonly<Record<Kind, string>> = {
    longsword: "longsword", armingSword: "arming sword", sabre: "sabre", katana: "katana",
    rapier: "rapier", dagger: "dagger", knife: "fighting knife",
  };
  export interface IShape {
    readonly double: boolean;
    readonly reverse: boolean;
    readonly curve: number;
    readonly thickness: number;
    readonly narrowing: number;
    readonly thinning: number;
    readonly pointLength: number;
    readonly pointFullness: number;
    readonly pointPlace: number;
    readonly edgeThickness: number;
    readonly spine: number;
    readonly ridge: number;
    readonly fuller: Readonly<{ place: number; width: number; depth: number; full?: number; ends?: number }> | null;
    readonly guardForm: "cross" | "disc" | "cup";
    readonly guard: number;
    readonly guardHeight: number;
    readonly guardWidth: number;
    readonly cupDepth: number;
    readonly bow: unknown;
    readonly grip: number;
    readonly cap: number | null;
    readonly pommel: number;
    readonly hilt: readonly [number, number, number];
  }
  const BASE = {
    curve: 0, thickness: 0.006, narrowing: 0.5, thinning: 0.6, pointLength: 0.06,
    pointFullness: 0.65, pointPlace: 0, edgeThickness: 0.0008, spine: 1, ridge: 0,
    fuller: null, guardForm: "cross", guardHeight: 0.012, guardWidth: 0.012,
    cupDepth: 0, bow: null, grip: 0.03, cap: null, pommel: 0.025, hilt: [0.3, 0.2, 0.5],
  } as const;
  export const SHAPES: Readonly<Record<Kind, IShape>> = {
    longsword: { ...BASE, double: true, reverse: false, guard: 0.22 },
    armingSword: { ...BASE, double: true, reverse: false, guard: 0.18 },
    sabre: { ...BASE, double: false, reverse: false, curve: 0.07, thickness: 0.007, ridge: -0.3, guard: 0.1 },
    katana: { ...BASE, double: false, reverse: false, curve: 0.018, thickness: 0.007, ridge: -0.2, guardForm: "disc", guard: 0.075, cap: 0.01 },
    rapier: { ...BASE, double: true, reverse: false, thickness: 0.006, narrowing: 0.4, pointLength: 0.03, guardForm: "cup", guard: 0.11, cupDepth: 0.045, cap: null },
    dagger: { ...BASE, double: true, reverse: true, thickness: 0.005, narrowing: 0.6, thinning: 0.7, pointLength: 0.3, guard: 0.08 },
    knife: { ...BASE, double: false, reverse: true, curve: 0, thickness: 0.0045, narrowing: 1, thinning: 1, pointLength: 0.35, pointFullness: 0.75, pointPlace: 0.4, guard: 0.05, guardWidth: 0.022, cap: 0.012, hilt: [0.25, 0.55, 0.2] },
  };
  export type Affordance = "edge" | "falseEdge" | "flat" | "grip" | "reverseGrip" | "tip";
  export type Dimension = "bladeLength" | "bladeWidth" | "hiltLength" | "balance" | "mass";
  export type Colored = "blade" | "guard" | "grip" | "pommel";
  export const COLORS: Readonly<Record<Kind, Readonly<Record<Colored, string>>>> = {
    longsword: { blade: "#c9ccd1", guard: "#8a8d91", grip: "#4a3324", pommel: "#8a8d91" },
    armingSword: { blade: "#c9ccd1", guard: "#8a8d91", grip: "#4a3324", pommel: "#8a8d91" },
    sabre: { blade: "#c9ccd1", guard: "#8a8d91", grip: "#4a3324", pommel: "#8a8d91" },
    katana: { blade: "#c9ccd1", guard: "#3a3a3a", grip: "#4a3324", pommel: "#8a8d91" },
    rapier: { blade: "#c9ccd1", guard: "#8a8d91", grip: "#4a3324", pommel: "#8a8d91" },
    dagger: { blade: "#c9ccd1", guard: "#8a8d91", grip: "#4a3324", pommel: "#8a8d91" },
    knife: { blade: "#c9ccd1", guard: "#8a8d91", grip: "#4a3324", pommel: "#8a8d91" },
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    bladeLength: "m", bladeWidth: "m", hiltLength: "m", balance: "m", mass: "kg",
  };
  export const MODELS = {
    longsword: { crecy: {}, regent: {} }, armingSword: { knight: {}, poitiers: {} },
    sabre: { officer: {}, trooper: {} }, katana: {}, rapier: {}, dagger: {}, knife: {},
  } as const;
  export const BANDS: Readonly<Record<Kind, Readonly<Record<string, never>>>> = {
    longsword: {}, armingSword: {}, sabre: {}, katana: {}, rapier: {}, dagger: {}, knife: {},
  };
  export const CHOICES = { kind: KINDS } as const;
  export const REFERENCE = {
    longsword: { bladeLength: 0.8, bladeWidth: 0.052, hiltLength: 0.168, mass: 1.2 },
    armingSword: { bladeLength: 0.8, bladeWidth: 0.046, hiltLength: 0.168, mass: 1.1 },
    sabre: { bladeLength: 0.7, bladeWidth: 0.04, hiltLength: 0.13, mass: 0.83 },
    katana: { bladeLength: 0.7, bladeWidth: 0.032, hiltLength: 0.265, mass: 1.05 },
    rapier: { bladeLength: 1.0, bladeWidth: 0.026, hiltLength: 0.16, mass: 1.0 },
    dagger: { bladeLength: 0.3, bladeWidth: 0.034, hiltLength: 0.145, mass: 0.35 },
    knife: { bladeLength: 0.18, bladeWidth: 0.03, hiltLength: 0.1236, mass: 0.32 },
  } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly kind?: Kind;
    readonly model?: string;
    readonly bladeLength?: PartMeasure;
    readonly bladeWidth?: PartMeasure;
    readonly bladeKg?: PartMeasure;
    readonly hiltLength?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly blade?: unknown;
    readonly hilt?: unknown;
    readonly build?: Readonly<Record<string, unknown>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a sword with its blade and grip places standing on its pommel. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSwordPart(params);
  }
}

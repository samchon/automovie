import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareCrossbarPart } from "../../../internal/templates/sport-equipment/declareCrossbarPart";
import { declareHighJumpPart } from "../../../internal/templates/sport-equipment/declareHighJumpPart";

/** The apparatus of the high jump or pole vault. */
export namespace AutoMovieArchetypeHighJump {
  export type Kind = "highJump" | "poleVault";
  export type Holds = "supports" | "pegs";
  export type Affordance = "bar" | "box";
  export type Dimension = "height" | "length" | "diameter" | "endLength" | "endWidth" | "span" | "above" | "uprightDiameter" | "uprightSpan" | "supportLength" | "supportWidth" | "supportThickness" | "armDiameter" | "pegDiameter" | "pegLength" | "pegBacking" | "baseLength" | "baseWidth" | "baseHeight" | "setback" | "plateThickness" | "boxLength" | "boxFloor" | "boxDepth" | "boxWidth" | "boxEnd" | "boxTop" | "mass";
  export const REFERENCE = { highJump: { length: 4, diameter: 0.03, height: 1, mass: 20 }, poleVault: { length: 4.5, diameter: 0.03, height: 2, mass: 60 } } as const;
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = { height: "m", length: "m", diameter: "m", endLength: "m", endWidth: "m", span: "m", above: "m", uprightDiameter: "m", uprightSpan: "m", supportLength: "m", supportWidth: "m", supportThickness: "m", armDiameter: "m", pegDiameter: "m", pegLength: "m", pegBacking: "m", baseLength: "m", baseWidth: "m", baseHeight: "m", setback: "m", plateThickness: "m", boxLength: "m", boxFloor: "m", boxDepth: "m", boxWidth: "m", boxEnd: "m", boxTop: "m", mass: "kg" };
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, import("@automovie/interface").IAutoMovieModelBand>>>>> = { highJump: {}, poleVault: {} };
  export const CHOICES = { kind: ["highJump", "poleVault"] as const } as const;
  export interface IBarParams extends Readonly<Partial<Record<"length" | "diameter" | "endLength" | "endWidth" | "barKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly kind?: Kind;
    readonly colors?: Readonly<Partial<Record<"bar" | "end", string>>>;
  }
  export interface IPartParams extends IBarParams, Readonly<Partial<Record<Exclude<Dimension, "mass" | "length" | "diameter"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly holds?: Holds; readonly box?: boolean; readonly crossbar?: boolean;
    /** Energy of a touch that knocks the crossbar off as `barOff`, joules. */
    readonly dislodge?: number;
    readonly colors?: Readonly<Partial<Record<"upright" | "bar" | "end" | "box", string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareHighJumpPart(params); }
  export function crossbarPart(params: IBarParams = {}): IAutoMoviePartAssembly { return declareCrossbarPart(params); }
}



import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareShieldPart } from "../../../internal/templates/weapons/declareShieldPart";

/** A buckler, round shield or strapped stage shield with its face, edge and holds. */
export namespace AutoMovieArchetypeShield {
  export type Kind = "buckler" | "round" | "strapped";
  export const KINDS: readonly Kind[] = ["buckler", "round", "strapped"];
  export type Edge = "bound" | "plain";
  export interface IForm { readonly name: string; readonly edge: Edge; readonly material: string; readonly density: number; }
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = {
    buckler: { name: "buckler", edge: "plain", material: "composite", density: 7850 },
    round: { name: "round shield", edge: "bound", material: "composite", density: 500 },
    strapped: { name: "strapped stage shield", edge: "plain", material: "foam", density: 90 },
  };
  export type Affordance = "face" | "edge" | "grip" | "boss" | "rim-positive-x" | "rim-negative-x" | "slung" | "forearm";
  export type Dimension =
    | "diameter" | "mass" | "boardThickness" | "binding" | "bossRadius" | "bossHeight"
    | "bossWall" | "holeRadius" | "gripDiameter" | "gripLength" | "gripOffset" | "gripRoom"
    | "strapOffset" | "strapSpan" | "strapWidth" | "strapThickness" | "armRoom";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    diameter: "m", mass: "kg", boardThickness: "m", binding: "m", bossRadius: "m",
    bossHeight: "m", bossWall: "m", holeRadius: "m", gripDiameter: "m", gripLength: "m",
    gripOffset: "m", gripRoom: "m", strapOffset: "m", strapSpan: "m", strapWidth: "m",
    strapThickness: "m", armRoom: "m",
  };
  export const MODELS = { buckler: { a315: { diameter: 0.4445, mass: 1.56 }, a316: { diameter: 0.527, mass: 1.73 } } } as const;
  export const BINDING: Readonly<Partial<Record<Dimension, number>>> = { binding: 0.004 };
  export const REFERENCE = {
    buckler: { diameter: 0.44, boardThickness: 0.001, mass: 1.6 },
    round: { diameter: 0.82, boardThickness: 0.008, mass: 4.2 },
    strapped: { diameter: 0.82, boardThickness: 0.035, mass: 0.45 },
  } as const;
  export type Colored = "board" | "boss" | "grip" | "binding" | "straps";
  export const COLORS: Readonly<Record<Exclude<Colored, "board">, string>> = {
    boss: "#6c7076", grip: "#4a3324", binding: "#5b4230", straps: "#645579",
  };
  export const CHOICES = { kind: KINDS } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly kind?: Kind;
    readonly edge?: Edge;
    readonly model?: string;
    readonly diameter?: PartMeasure;
    readonly thickness?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly material?: string;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a shield with its face, edge, boss, holds and optional forearm place. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareShieldPart(params);
  }
}

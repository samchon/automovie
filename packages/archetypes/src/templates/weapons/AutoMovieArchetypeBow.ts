import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareBowPart } from "../../../internal/templates/weapons/declareBowPart";

/** A hand bow or spanning crossbow with limbs, string and trigger. */
export namespace AutoMovieArchetypeBow {
  export type Kind = "longbow" | "recurve" | "horseBow" | "crossbow";
  export const KINDS: readonly Kind[] = ["longbow", "recurve", "horseBow", "crossbow"];
  export type Affordance =
    | "grip" | "nock" | "upperLimb" | "lowerLimb" | "string" | "draw" | "trigger" | "crank";
  export type Dimension =
    | "length" | "depth" | "brace" | "draw" | "nockHeight" | "mass" | "triggerTravel" | "riserLength";
  export type Colored = "riser" | "limbs" | "stock" | "steel" | "nock" | "string";
  export const COLORS: Readonly<Record<Colored, string>> = {
    riser: "#8a5a2b", limbs: "#a8743f", stock: "#7a5230", steel: "#55595f",
    nock: "#c9a227", string: "#e8e1cf",
  };
  export const HAND_BOWS = {
    longbow: { name: "longbow", brace: 0.16, riser: null, surface: "wood", drawLength: 0.71, string: 0.002 },
    recurve: { name: "recurve", brace: 0.22, riser: 1.8, surface: "wood", drawLength: 0.71, string: 0.002 },
    horseBow: { name: "horse bow", brace: 0.17, riser: 1.6, surface: "wood", drawLength: 0.71, string: 0.002 },
  } as const;
  export const DRAW_LENGTH = { longbow: 0.71, recurve: 0.71, horseBow: 0.71, crossbow: 0.24 } as const;
  export const UNITS = {
    length: "m", depth: "m", brace: "m", draw: "N", nockHeight: "m", mass: "kg",
    triggerTravel: "m", riserLength: "m",
  } as const;
  export const MODELS = { longbow: {}, recurve: {}, horseBow: {}, crossbow: {} } as const;
  export const BRACES = {} as const;
  export const WEIGHTS = { horseBow: {} } as const;
  export const BANDS = { longbow: {}, recurve: {}, horseBow: {}, crossbow: {} } as const;
  export interface ICrossbow {
    readonly stock: number; readonly fore: number; readonly nut: number; readonly rest: number;
    readonly travel: number; readonly turns: number; readonly handle: number; readonly axle: number;
    readonly trigger: number; readonly triggerDiameter: number; readonly release: number;
    readonly string: number; readonly stirrup: number; readonly stirrupWidth: number;
    readonly stirrupReach: number; readonly thickness: number; readonly caseRadius: number;
    readonly caseHeight: number; readonly crankGrip: number; readonly crankGripRadius: number;
  }
  export const CROSSBOW: Readonly<ICrossbow> = {
    stock: 0.9144, fore: 0.08255, nut: 0.3556, rest: 0.1524, travel: 0.1397, turns: 30,
    handle: 0.2286, axle: 0.1778, trigger: 0.20955, triggerDiameter: 0.009525, release: 0.5,
    string: 0.0015, stirrup: 0.041275, stirrupWidth: 0.12, stirrupReach: 0.1,
    thickness: 0.0127, caseRadius: 0.05, caseHeight: 0.03, crankGrip: 0.1, crankGripRadius: 0.012,
  };
  export const CHOICES = { kind: KINDS } as const;
  export const REFERENCE = {
    longbow: { nockHeight: 0.012 },
    recurve: { depth: 0.03, mass: 1.8, draw: 160 },
    horseBow: { depth: 0.025, nockHeight: 0.012, riserLength: 0.25 },
    crossbow: { triggerTravel: 0.01, spanning: "cranequin" },
  } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly kind?: Kind;
    readonly spanning?: "cranequin" | "stirrup";
    readonly length?: PartMeasure;
    readonly drawTravel?: PartMeasure;
    readonly triggerTravel?: PartMeasure;
    readonly limbFlex?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly material?: string;
    readonly totalKg?: number;
  }

  /** Declare a stage bow or crossbow with its string, grips and controls. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBowPart(params);
  }
}

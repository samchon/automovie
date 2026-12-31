import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { BOW_COLORS } from "../../internal/templates/weapons/BOW_COLORS";
import { BOW_CROSSBOW } from "../../internal/templates/weapons/BOW_CROSSBOW";
import { BOW_HAND_SPECS } from "../../internal/templates/weapons/BOW_HAND_SPECS";
import { BOW_REFERENCE } from "../../internal/templates/weapons/BOW_REFERENCE";
import { declareBowPart } from "../../internal/templates/weapons/declareBowPart";

/** A hand bow or spanning crossbow with limbs, string and trigger. */
export namespace AutoMovieArchetypeBow {
  export type Kind = "longbow" | "recurve" | "horseBow" | "crossbow";
  export const KINDS: readonly Kind[] = ["longbow", "recurve", "horseBow", "crossbow"];
  export type Affordance =
    | "grip" | "nock" | "upperLimb" | "lowerLimb" | "string" | "draw" | "trigger" | "crank";
  export type Dimension =
    | "length" | "depth" | "brace" | "draw" | "nockHeight" | "mass" | "triggerTravel" | "riserLength";
  export type Colored = "riser" | "limbs" | "stock" | "steel" | "nock" | "string";
  export const COLORS: Readonly<Record<Colored, string>> = BOW_COLORS;
  export const HAND_BOWS = BOW_HAND_SPECS;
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
  export const CROSSBOW: Readonly<ICrossbow> = BOW_CROSSBOW;
  export const CHOICES = { kind: KINDS } as const;
  export const REFERENCE = BOW_REFERENCE;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly kind?: Kind;
    readonly spanning?: "cranequin" | "stirrup";
    readonly length?: PartMeasure;
    readonly drawTravel?: PartMeasure;
    readonly triggerTravel?: PartMeasure;
    readonly limbFlex?: PartMeasure;
    /** Resting distance of the string ahead of the grip along `+Z`, metres. */
    readonly brace?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly material?: string;
    /** Explicit weight rule for the riser or stock. */
    readonly partWeight?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string>;
    readonly totalKg?: number;
    /** Color overrides over {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a stage bow or crossbow with its string, grips and controls. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBowPart(params);
  }
}

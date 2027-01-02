import { VAULTING_POLE_SERIES } from "../../../internal/templates/sport-equipment/VAULTING_POLE_SERIES";
import { VAULTING_POLE_REFERENCE } from "../../../internal/templates/sport-equipment/VAULTING_POLE_REFERENCE";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declareVaultingPolePart } from "../../../internal/templates/sport-equipment/declareVaultingPolePart";
/** The long pole a pole vaulter runs with, plants and bends. */
export namespace AutoMovieArchetypeVaultingPole {
  export type Bend = `bend${number}`;
  export type Affordance = "tip" | "topGrip" | "lowerGrip" | "shaftGrip" | Bend;
  export interface IRidden { readonly rides?: Bend }
  export type Dimension = "length" | "diameter" | "hold" | "spacing" | "mass" | "rating";
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = { length: "m", diameter: "m", hold: "m", spacing: "m", mass: "kg", rating: "kg" };
  export type Series = "235" | "305" | "520";
  export const SERIES: Readonly<Record<Series, Readonly<Partial<Record<Dimension, number>>>>> = VAULTING_POLE_SERIES;
  export const COLORS: Readonly<Record<"pole", string>> = { pole: "#d8c23a" };
  export const BANDS: Readonly<Partial<Record<Dimension, import("@automovie/interface").IAutoMovieModelBand>>> = {};
  export const CHOICES = { series: ["235", "305", "520"] as const } as const;
  export const REFERENCE = VAULTING_POLE_REFERENCE;
  export interface IPartParams extends Readonly<Partial<Record<"length" | "hold" | "spacing" | "diameter" | "handLength" | "turn" | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly series?: Series; readonly links?: number;
    readonly bend?: Readonly<{
      readonly shortest?: IAutoMovieModelDeclaration.IExpression<string>;
      readonly turn?: IAutoMovieModelDeclaration.IExpression<string>;
      readonly longest?: IAutoMovieModelDeclaration.IExpression<string>;
      readonly halvings?: number;
    }>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"]; readonly colors?: Readonly<Partial<Record<"pole", string>>>;
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly { return declareVaultingPolePart(params); }
}

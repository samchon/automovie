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
  export const SERIES: Readonly<Record<Series, Readonly<Partial<Record<Dimension, number>>>>> = { "235": { length: 7 * 0.3048 + 8 * 0.0254 }, "305": { length: 10 * 0.3048, rating: 90 * 0.45359237 }, "520": { length: 17 * 0.3048 + 0.0254 } };
  export const COLORS: Readonly<Record<"pole", string>> = { pole: "#d8c23a" };
  export const BANDS: Readonly<Partial<Record<Dimension, import("@automovie/interface").IAutoMovieModelBand>>> = {};
  export const CHOICES = { series: ["235", "305", "520"] as const } as const;
  export const REFERENCE = { length: 7 * 0.3048 + 8 * 0.0254, diameter: 0.03, hold: 0.1, spacing: 0.45, handLength: 0.1, mass: 1.5 } as const;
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


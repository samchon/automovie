import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareHurdlePart } from "../../../internal/templates/sport-field/declareHurdlePart";

/** A hurdle across a running lane with adjustable counterweights. */
export namespace AutoMovieArchetypeHurdle {
  export type Kind = "men110" | "women100" | "men400" | "women400";
  export type Affordance = "top" | "bar" | "leftWeight" | "rightWeight";
  export type Dimension =
    | "height" | "width" | "footLength" | "postThickness" | "barHeight" | "barDepth"
    | "barEdge" | "railHeight" | "weight" | "weightLength" | "weightHeight"
    | "weightSetback" | "mass";
  export interface IParams
    extends Partial<Record<Dimension, number>> {
    location?: unknown;
    colors?: Readonly<Partial<Record<"foot" | "upright" | "weight" | "bar", string>>>;
    barDensity: number;
    mass: number;
    footLength: number;
    postThickness: number;
    barDepth: number;
    kind?: Kind;
    id?: string;
  }
  export const REFERENCE = {
    height: 1.067, width: 1.2, footLength: 0.6, postThickness: 0.03, barHeight: 0.04,
    barDepth: 0.02, barEdge: 0.01, railHeight: 0.3, weight: 3.8, weightLength: 0.12,
    weightHeight: 0.12, weightSetback: 0.45, barDensity: 0.3, mass: 10,
  } as const;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    height: "m", width: "m", footLength: "m", postThickness: "m", barHeight: "m",
    barDepth: "m", barEdge: "m", railHeight: "m", weight: "kg", weightLength: "m",
    weightHeight: "m", weightSetback: "m", mass: "kg",
  };
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>>>>>> = {
    men110: {}, women100: {}, men400: {}, women400: {},
  };
  export const CHOICES = { kind: ["men110", "women100", "men400", "women400"] as const } as const;

  export interface IPartParams {
    readonly kind?: Kind;
    readonly height?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly width?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly footLength?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly postThickness?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly barHeight?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly barDepth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly barEdge?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly railHeight?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly weightLength?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly weightHeight?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly weightSetback?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly weightKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly barKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly colors?: Readonly<Partial<Record<"foot" | "upright" | "weight" | "bar", string>>>;
  }

  /** Declare a hurdle across local X with feet toward -Z and sliding counterweights. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHurdlePart(params);
  }
}

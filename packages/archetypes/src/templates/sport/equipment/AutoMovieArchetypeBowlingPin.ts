import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareBowlingPinPart } from "../../../internal/templates/sport-equipment/declareBowlingPinPart";

/** Public ten-pin bowling-pin producer. */
export namespace AutoMovieArchetypeBowlingPin {
  export type Affordance = "rest" | "belly";
  export type Dimension = "height" | "baseDiameter" | "bellyDiameter" | "bellyHeight" | "neckDiameter" | "neckHeight" | "headDiameter" | "mass";
  export type Colored = "body" | "bands";
  export const COLORS: Readonly<Record<Colored, string>> = { body: "#f7f2e9", bands: "#b12731" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = {
    height: "m", baseDiameter: "m", bellyDiameter: "m", bellyHeight: "m", neckDiameter: "m", neckHeight: "m", headDiameter: "m", mass: "kg",
  };
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly sizes?: "published" | "specimen";
    readonly material?: string;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBowlingPinPart(params);
  }
}

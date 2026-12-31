import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareBaseballBatPart } from "../../../internal/templates/sport-equipment/declareBaseballBatPart";

/** Declares a wooden baseball bat. */
export namespace AutoMovieArchetypeBaseballBat {
  export type Shape = "barrelLength" | "knobDiameter" | "knobLength" | "sweet" | "tipLength";
  export type Followed = "handleLength" | "tipDiameter" | "hands";
  export type Dimension = Shape | Followed | "diameter" | "handleDiameter" | "length" | "mass";
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = {
    barrelLength: "m", knobDiameter: "m", knobLength: "m", sweet: "m", tipLength: "m", handleLength: "m", tipDiameter: "m", hands: "m", diameter: "m", handleDiameter: "m", length: "m", mass: "kg",
  };
  export const REFERENCE = { barrelLength: 0.254, knobDiameter: 0.0508, knobLength: 0.02, sweet: 0.1397, tipLength: 0.02, diameter: 0.065, handleDiameter: 0.024 } as const;
  export type Affordance = "grip" | "primaryGrip" | "supportGrip" | "face";
  export type Model = "s154" | "s155" | "t153" | "t156";
  export const MODELS: Readonly<Record<Model, Readonly<Partial<Record<Dimension, number>>>>> = {
    s154: { length: 0.89408, mass: 0.9609167 },
    s155: { length: 0.89154, mass: 0.9637474 },
    t153: { length: 0.89408, mass: 0.9637474 },
    t156: { length: 0.89154, mass: 0.9779205 },
  };
  export type Colored = "wood";
  export const COLORS: Readonly<Record<Colored, string>> = { wood: "#c99a63" };
  export const CHOICES = { model: ["s154", "s155", "t153", "t156"] as const } as const;
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly model?: Model;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBaseballBatPart(params);
  }
}

import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareWaterPoloBallPart } from "../../../internal/templates/sport-equipment-b/declareWaterPoloBallPart";

/** The ball of water polo, in the men's or the women's size. */
export namespace AutoMovieArchetypeWaterPoloBall {
  export type Affordance = "grip" | "top";
  export type Dimension = "circumference" | "diameter" | "mass" | "wall";

  /** The authored colour of a water polo ball. */
  export const COLOR: string = "#edc93b";

  /** Units of the cited regulation dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    circumference: "m",
    diameter: "m",
    mass: "kg",
    wall: "m",
  };

  const RULES = {
    type: "web" as const,
    title: "World Aquatics water polo rules",
    address: "https://www.worldaquatics.com" as const,
    reads: "Ball specifications for men and women",
  };

  /** Regulation circumference and mass of the men's ball. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = {
    circumference: { unit: "m", minimum: 0.68, maximum: 0.71, source: RULES },
    mass: { unit: "kg", minimum: 0.4, maximum: 0.45, source: RULES },
  };

  /** Regulation circumference and mass of the women's ball. */
  export const WOMEN_BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = {
    circumference: { unit: "m", minimum: 0.65, maximum: 0.67, source: RULES },
    mass: BANDS.mass,
  };

  /** A water polo ball as one part, metres and kilograms. */
  export interface IPartParams {
    readonly sizes?: "published" | "specimen";
    readonly game?: "men" | "women";
    readonly circumference?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly material?: string;
    readonly color?: string;
    readonly wall?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a water polo ball as one part resting with its lowest point on `base`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareWaterPoloBallPart(params);
  }
}

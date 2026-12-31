import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareCricketWicketPart } from "../../../internal/templates/sport-field/declareCricketWicketPart";

/** A cricket wicket with three stumps and optional bails. */
export namespace AutoMovieArchetypeCricketWicket {
  export type Kind = "senior" | "specimen";
  export type Affordance = "leftStump" | "middleStump" | "rightStump" | "leftBail" | "rightBail";
  export type Dimension =
    | "height" | "width" | "diameter" | "buried" | "groove" | "grooveWidth" | "crown"
    | "footRun" | "topRun" | "grooveFoot" | "grooveTop" | "barrelLength" | "barrelDiameter"
    | "longSpigot" | "shortSpigot" | "spigotDiameter" | "mass";

  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    height: "m", width: "m", diameter: "m", buried: "m", groove: "m", grooveWidth: "m",
    crown: "m", footRun: "m", topRun: "m", grooveFoot: "deg", grooveTop: "deg",
    barrelLength: "m", barrelDiameter: "m", longSpigot: "m", shortSpigot: "m",
    spigotDiameter: "m", mass: "kg",
  };
  export const SIZES: Readonly<Partial<Record<Dimension, number>>> = {
    height: 0.71, width: 0.2286, barrelLength: 0.054,
  };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    diameter: 0.038, groove: 0.02, barrelDiameter: 0.02, spigotDiameter: 0.006, mass: 1.5,
  };
  export type Colored = "wood";
  export const COLORS: Readonly<Record<Colored, string>> = { wood: "#d2a679" };

  export interface IPartParams {
    readonly height?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly width?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly diameter?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly bails?: boolean;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a cricket wicket across local X with three stumps and optional bails. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCricketWicketPart(params);
  }
}

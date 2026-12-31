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
    crown: "m", footRun: "m", topRun: "m", grooveFoot: "degrees", grooveTop: "degrees",
    barrelLength: "m", barrelDiameter: "m", longSpigot: "m", shortSpigot: "m",
    spigotDiameter: "m", mass: "kg",
  };
  export const SIZES: Readonly<Partial<Record<Dimension, number>>> = {
    height: 0.7112, width: 0.2286, barrelLength: 0.054, longSpigot: 0.035, shortSpigot: 0.0206,
  };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    diameter: 0.0381, barrelDiameter: 0.018, spigotDiameter: 0.008, groove: 0.006, mass: 1.5,
  };
  export type Colored = "wood";
  export const COLORS: Readonly<Record<Colored, string>> = { wood: "#d2a679" };

  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "footRun" | "topRun" | "grooveFoot" | "grooveTop" | "mass">, IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly bails?: boolean;
    /** Joules a hit needs to knock the bails off; absent leaves them in place. */
    readonly dislodge?: number;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a cricket wicket across local X with three stumps and optional bails. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCricketWicketPart(params);
  }
}

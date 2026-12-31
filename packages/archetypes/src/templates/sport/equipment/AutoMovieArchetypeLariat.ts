import type { IAutoMovieModelDeclaration, IAutoMovieModelYieldCord, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareLariatPart } from "../../../internal/templates/sport-equipment/declareLariatPart";
/** A lariat, lasso or catch rope. */
export namespace AutoMovieArchetypeLariat {
  export type Affordance = "spoke" | "coils" | "hondo" | "loop" | "close" | "draw" | "eye" | "tail";
  export type Dimension = "length" | "diameter" | "loop" | "spoke" | "hondoLength" | "coilRadius" | "slack" | "holdLength" | "close" | "givenDiameter" | "mass";
  export type Colored = "hondo" | "rope";
  export const COLORS: Readonly<Record<Colored, string>> = { hondo: "#b09a70", rope: "#c9b48a" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "">> = { length: "m", diameter: "m", loop: "m", spoke: "m", hondoLength: "m", coilRadius: "m", slack: "m", holdLength: "m", close: "m", givenDiameter: "m", mass: "kg" };
  export const REFERENCE = { length: 10.668, diameter: 0.009525, loop: 1.2, spoke: 0.9, mass: 0.6, turns: 5, hondoLength: 0.06, coilRadius: 0.18, slack: 0.1, holdLength: 0.12 } as const;
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "close" | "givenDiameter"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly turns?: number; readonly lengths?: number; readonly matter?: IAutoMovieModelYieldCord["matter"]; readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareLariatPart(params); }
}

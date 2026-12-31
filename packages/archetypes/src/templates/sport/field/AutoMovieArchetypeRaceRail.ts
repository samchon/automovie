import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareRaceRailPart } from "../../../internal/templates/sport-field/declareRaceRailPart";

/** A racetrack inner rail on posts round an oval infield. */
export namespace AutoMovieArchetypeRaceRail {
  export type Affordance = "start";
  export type Dimension = "lap" | "radius" | "height" | "post" | "spacing" | "mass";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    lap: "m", radius: "m", height: "m", post: "m", spacing: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    lap: 1609.344, radius: 140, height: 1, post: 0.04, spacing: 8, mass: 15,
  };

  export interface IPartParams {
    readonly lap?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly radius?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly height?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly post?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly spacing?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly colors?: Readonly<Partial<Record<"rail", string>>>;
  }

  /** Declare a race rail round `base` with its start on the home straight. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRaceRailPart(params);
  }
}

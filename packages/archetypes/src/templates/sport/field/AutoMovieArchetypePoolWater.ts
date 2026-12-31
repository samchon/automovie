import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declarePoolWaterPart } from "../../../internal/templates/sport-field/declarePoolWaterPart";

/** The water of a swimming pool. */
export namespace AutoMovieArchetypePoolWater {
  export type Dimension = "width" | "length";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = { width: "m", length: "m" };
  export const REFERENCE = { width: 10, length: 25 } as const;

  export interface IPartParams {
    readonly width?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly length?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly colors?: Readonly<Partial<Record<"water", string>>>;
  }

  /** Declare a rectangular drawn-only pool water surface at y = 0. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePoolWaterPart(params);
  }
}

import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declarePuttingGreenPart } from "../../../internal/templates/sport-field/declarePuttingGreenPart";

/** A square putting green with a sunken golf cup at the centre. */
export namespace AutoMovieArchetypePuttingGreen {
  export type Affordance = "green" | "cup";
  export interface IHole {
    diameter: number;
    depth: number;
    floor: number;
  }
  export const REFERENCE = { side: 6, mass: 1000 } as const;

  export interface IPartParams {
    readonly side?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly hole?: Readonly<{
      readonly diameter?: IAutoMovieModelDeclaration.IExpression<string>;
      readonly depth?: IAutoMovieModelDeclaration.IExpression<string>;
      readonly floor?: IAutoMovieModelDeclaration.IExpression<string>;
    }>;
    readonly colors?: Readonly<Partial<Record<"turf" | "cup", string>>>;
  }

  /** Declare a square putting green with its turf surface at y = 0. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePuttingGreenPart(params);
  }
}

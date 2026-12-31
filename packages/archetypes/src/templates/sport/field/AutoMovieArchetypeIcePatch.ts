import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareIcePatchPart } from "../../../internal/templates/sport-field/declareIcePatchPart";

/** A level patch of freshwater ice with a finite contact surface. */
export namespace AutoMovieArchetypeIcePatch {
  export type Dimension = "width" | "length" | "thickness" | "mass";
  export type Colored = "ice";
  export const COLORS: Readonly<Record<Colored, string>> = { ice: "#bcdcf2" };
  export const REFERENCE = { width: 2, length: 4, thickness: 0.05 } as const;

  export interface IPartParams {
    readonly width?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly length?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly thickness?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a level rectangular ice slab with its upper face at y = 0. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareIcePatchPart(params);
  }
}

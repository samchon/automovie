import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareHatchPart } from "../../internal/templates/AutoMovieArchetypeHatch/declareHatchPart";

/** Roof hatch curb and cover with hinge, push and mouth contacts */
export namespace AutoMovieArchetypeHatch {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Hatch construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly width?: Measure;
    readonly depth?: Measure;
    readonly height?: Measure;
    readonly cover?: Measure;
    readonly curb?: Measure;
    readonly mass?: Measure;
    readonly color?: string;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Roof hatch curb and cover with hinge, push and mouth contacts */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHatchPart(input);
  }
}
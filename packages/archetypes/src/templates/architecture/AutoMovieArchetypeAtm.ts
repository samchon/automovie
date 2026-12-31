import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareAtmPart } from "../../internal/templates/AutoMovieArchetypeAtm/declareAtmPart";

/** Cash machine cabinet with screen and service sites */
export namespace AutoMovieArchetypeAtm {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Atm construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly width?: Measure;
    readonly height?: Measure;
    readonly depth?: Measure;
    readonly mass?: Measure;
    readonly sizes?: string;
    readonly build?: Readonly<Record<string, unknown>>;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Cash machine cabinet with screen and service sites */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareAtmPart(input);
  }
}
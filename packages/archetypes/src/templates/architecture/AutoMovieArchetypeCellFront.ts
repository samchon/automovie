import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareCellFrontPart } from "../../internal/templates/AutoMovieArchetypeCellFront/declareCellFrontPart";

/** Barred cell front with bars, braces and grip contacts */
export namespace AutoMovieArchetypeCellFront {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one CellFront construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly width?: Measure;
    readonly height?: Measure;
    readonly diameter?: Measure;
    readonly spacing?: Measure;
    readonly brace?: Measure;
    readonly flat?: Measure;
    readonly flatWidth?: Measure;
    readonly mass?: Measure;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Barred cell front with bars, braces and grip contacts */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCellFrontPart(input);
  }
}
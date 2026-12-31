import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareCrosstiePart } from "../../internal/templates/AutoMovieArchetypeCrosstie/declareCrosstiePart";

/** Railway crosstie beam with top and edge contacts */
export namespace AutoMovieArchetypeCrosstie {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Crosstie construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly section?: string;
    readonly tieLength?: string;
    readonly height?: Measure;
    readonly length?: Measure;
    readonly width?: Measure;
    readonly mass?: Measure;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Railway crosstie beam with top and edge contacts */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCrosstiePart(input);
  }
}
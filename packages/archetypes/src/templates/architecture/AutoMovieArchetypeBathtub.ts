import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareBathtubPart } from "../../internal/templates/AutoMovieArchetypeBathtub/declareBathtubPart";

/** Wall-backed bathtub with rim, apron and well contact sites */
export namespace AutoMovieArchetypeBathtub {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Bathtub construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly length?: Measure;
    readonly width?: Measure;
    readonly rim?: Measure;
    readonly waterDepth?: Measure;
    readonly wellDepth?: Measure;
    readonly wellLength?: Measure;
    readonly wellWidth?: Measure;
    readonly mass?: Measure;
    readonly drawings?: Readonly<Record<string, unknown>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Wall-backed bathtub with rim, apron and well contact sites */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBathtubPart(input);
  }
}
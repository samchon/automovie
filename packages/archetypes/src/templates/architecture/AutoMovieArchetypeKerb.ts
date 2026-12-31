import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareKerbPart } from "../../internal/templates/AutoMovieArchetypeKerb/declareKerbPart";

/** Kerb or step block with top and edge contacts */
export namespace AutoMovieArchetypeKerb {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Kerb construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly kind?: string;
    readonly form?: Readonly<Record<string, unknown>>;
    readonly color?: string;
    readonly height?: Measure;
    readonly unitHeight?: Measure;
    readonly depth?: Measure;
    readonly length?: Measure;
    readonly batterWidth?: Measure;
    readonly batterHeight?: Measure;
    readonly mass?: Measure;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Kerb or step block with top and edge contacts */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareKerbPart(input);
  }
}
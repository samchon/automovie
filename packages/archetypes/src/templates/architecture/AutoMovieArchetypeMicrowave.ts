import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareMicrowavePart } from "../../internal/templates/AutoMovieArchetypeMicrowave/declareMicrowavePart";

/** Microwave cabinet with hinged-door contacts, cavity and keypad sites */
export namespace AutoMovieArchetypeMicrowave {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Microwave construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly cavityDepth?: Measure;
    readonly cavityHeight?: Measure;
    readonly cavityWidth?: Measure;
    readonly depth?: Measure;
    readonly height?: Measure;
    readonly width?: Measure;
    readonly mass?: Measure;
    readonly drawings?: Readonly<Record<string, unknown>>;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Microwave cabinet with hinged-door contacts, cavity and keypad sites */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareMicrowavePart(input);
  }
}
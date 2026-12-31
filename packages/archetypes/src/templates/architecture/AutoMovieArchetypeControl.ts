import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareControlPart } from "../../internal/templates/AutoMovieArchetypeControl/declareControlPart";

/** Lever or dial control with panel, shaft and knob */
export namespace AutoMovieArchetypeControl {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Control construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly kind?: string;
    readonly height?: Measure;
    readonly rise?: Measure;
    readonly radius?: Measure;
    readonly head?: Measure;
    readonly proud?: Measure;
    readonly turn?: Measure;
    readonly reverse?: Measure;
    readonly mass?: Measure;
    readonly lever?: Readonly<Record<string, unknown>>;
    readonly dial?: Readonly<Record<string, unknown>>;
    readonly build?: Readonly<Record<string, unknown>>;
    readonly drawings?: Readonly<Record<string, unknown>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Lever or dial control with panel, shaft and knob */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareControlPart(input);
  }
}
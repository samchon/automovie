import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareGatePart } from "../../internal/templates/AutoMovieArchetypeGate/declareGatePart";

/** Turnstile or speed gate cabinets with barrier arm and release channel */
export namespace AutoMovieArchetypeGate {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Gate construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly kind?: string;
    readonly wing?: Measure;
    readonly passage?: Measure;
    readonly width?: Measure;
    readonly height?: Measure;
    readonly length?: Measure;
    readonly barrier?: Measure;
    readonly reach?: Measure;
    readonly arm?: Measure;
    readonly mass?: Measure;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Turnstile or speed gate cabinets with barrier arm and release channel */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareGatePart(input);
  }
}
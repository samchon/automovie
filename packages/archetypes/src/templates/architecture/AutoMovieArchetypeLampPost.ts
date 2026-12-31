import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareLampPostPart } from "../../internal/templates/AutoMovieArchetypeLampPost/declareLampPostPart";

/** Lamp post with base, turned shaft, luminaire and light site */
export namespace AutoMovieArchetypeLampPost {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one LampPost construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly base?: Measure;
    readonly baseHeight?: Measure;
    readonly diameter?: Measure;
    readonly head?: Measure;
    readonly headHeight?: Measure;
    readonly height?: Measure;
    readonly top?: Measure;
    readonly mass?: Measure;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Lamp post with base, turned shaft, luminaire and light site */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLampPostPart(input);
  }
}
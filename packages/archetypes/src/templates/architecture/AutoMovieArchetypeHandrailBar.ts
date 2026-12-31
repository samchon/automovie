import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareHandrailBarPart } from "../../internal/templates/AutoMovieArchetypeHandrailBar/declareHandrailBarPart";

/** Horizontal handrail bar with a grip site and end mounts */
export namespace AutoMovieArchetypeHandrailBar {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one HandrailBar construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly height?: Measure;
    readonly diameter?: Measure;
    readonly length?: Measure;
    readonly post?: Measure;
    readonly gap?: Measure;
    readonly mass?: Measure;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Horizontal handrail bar with a grip site and end mounts */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHandrailBarPart(input);
  }
}
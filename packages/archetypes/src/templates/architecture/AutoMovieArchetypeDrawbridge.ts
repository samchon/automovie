import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareDrawbridgePart } from "../../internal/templates/AutoMovieArchetypeDrawbridge/declareDrawbridgePart";

/** Hinged timber drawbridge deck with heel, toe and corner contacts */
export namespace AutoMovieArchetypeDrawbridge {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Drawbridge construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly length?: Measure;
    readonly width?: Measure;
    readonly plank?: Measure;
    readonly beam?: Measure;
    readonly beamDepth?: Measure;
    readonly joint?: Measure;
    readonly pin?: Measure;
    readonly raise?: Measure;
    readonly mass?: Measure;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Hinged timber drawbridge deck with heel, toe and corner contacts */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDrawbridgePart(input);
  }
}
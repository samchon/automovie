import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareJerseyBarrierPart } from "../../internal/templates/AutoMovieArchetypeJerseyBarrier/declareJerseyBarrierPart";

/** Jersey barrier with top and edge contacts */
export namespace AutoMovieArchetypeJerseyBarrier {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one JerseyBarrier construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly curb?: Measure;
    readonly height?: Measure;
    readonly length?: Measure;
    readonly lowerAngle?: Measure;
    readonly lowerFace?: Measure;
    readonly massPerMetre?: Measure;
    readonly top?: Measure;
    readonly width?: Measure;
    readonly mass?: Measure;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Jersey barrier with top and edge contacts */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareJerseyBarrierPart(input);
  }
}
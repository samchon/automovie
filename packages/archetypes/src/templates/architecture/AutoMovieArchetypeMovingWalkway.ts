import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareMovingWalkwayPart } from "../../internal/templates/AutoMovieArchetypeMovingWalkway/declareMovingWalkwayPart";

/** Horizontal moving walkway with landings, band, handrails and run channel */
export namespace AutoMovieArchetypeMovingWalkway {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one MovingWalkway construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly length?: Measure;
    readonly width?: Measure;
    readonly handrail?: Measure;
    readonly mass?: Measure;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Horizontal moving walkway with landings, band, handrails and run channel */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareMovingWalkwayPart(input);
  }
}
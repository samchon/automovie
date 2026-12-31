import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareClimbingHoldPart } from "../../internal/templates/AutoMovieArchetypeClimbingHold/declareClimbingHoldPart";

/** Sculpted climbing hold with grip and toe contacts */
export namespace AutoMovieArchetypeClimbingHold {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one ClimbingHold construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly width?: Measure;
    readonly rise?: Measure;
    readonly depth?: Measure;
    readonly mass?: Measure;
    readonly color?: string;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Sculpted climbing hold with grip and toe contacts */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareClimbingHoldPart(input);
  }
}
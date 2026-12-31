import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareEscalatorPart } from "../../internal/templates/AutoMovieArchetypeEscalator/declareEscalatorPart";

/** Escalator truss, landings, rails and run channel */
export namespace AutoMovieArchetypeEscalator {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Escalator construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly rise?: Measure;
    readonly incline?: Measure;
    readonly speed?: Measure;
    readonly landing?: Measure;
    readonly railOffset?: Measure;
    readonly railDiameter?: Measure;
    readonly flat?: Measure;
    readonly mass?: Measure;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Escalator truss, landings, rails and run channel */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareEscalatorPart(input);
  }
}
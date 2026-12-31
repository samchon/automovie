import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareHandholdPart } from "../../internal/templates/AutoMovieArchetypeHandhold/declareHandholdPart";

/** Pole or strap handhold with grip, rail and swing contacts */
export namespace AutoMovieArchetypeHandhold {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Handhold construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly kind?: string;
    readonly strap?: string;
    readonly sizes?: string;
    readonly height?: Measure;
    readonly diameter?: Measure;
    readonly length?: Measure;
    readonly run?: Measure;
    readonly tape?: Measure;
    readonly mass?: Measure;
    readonly build?: Readonly<Record<string, unknown>>;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Pole or strap handhold with grip, rail and swing contacts */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHandholdPart(input);
  }
}
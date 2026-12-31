import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareBollardPart } from "../../internal/templates/AutoMovieArchetypeBollard/declareBollardPart";

/** Ground-standing steel bollard with shaft grip and top surface */
export namespace AutoMovieArchetypeBollard {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Bollard construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly diameter?: Measure;
    readonly height?: Measure;
    readonly mass?: Measure;
    readonly model?: string;
    readonly source?: string;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Ground-standing steel bollard with shaft grip and top surface */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBollardPart(input);
  }
}
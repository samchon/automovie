import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareBeerTapPart } from "../../internal/templates/AutoMovieArchetypeBeerTap/declareBeerTapPart";

/** Dual draught beer tap tower with two spouts and pulls */
export namespace AutoMovieArchetypeBeerTap {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one BeerTap construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly Published?: string;
    readonly plate?: Measure;
    readonly bodyWidth?: Measure;
    readonly studWidth?: Measure;
    readonly headWidth?: Measure;
    readonly pull?: Measure;
    readonly mass?: Measure;
    readonly drawings?: Readonly<Record<string, unknown>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Dual draught beer tap tower with two spouts and pulls */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBeerTapPart(input);
  }
}
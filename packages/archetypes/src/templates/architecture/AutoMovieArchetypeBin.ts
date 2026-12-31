import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareBinPart } from "../../internal/templates/AutoMovieArchetypeBin/declareBinPart";

/** Wheeled bin with lid, grips and service pockets */
export namespace AutoMovieArchetypeBin {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one Bin construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly width?: Measure;
    readonly depth?: Measure;
    readonly height?: Measure;
    readonly top?: Measure;
    readonly overallDepth?: Measure;
    readonly baseDepth?: Measure;
    readonly handle?: Measure;
    readonly wheel?: Measure;
    readonly mass?: Measure;
    readonly kind?: string;
    readonly source?: string;
    readonly id?: string;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Wheeled bin with lid, grips and service pockets */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBinPart(input);
  }
}
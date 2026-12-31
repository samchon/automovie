import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareOverheadBinPart } from "../../internal/templates/AutoMovieArchetypeOverheadBin/declareOverheadBinPart";

/** Overhead luggage bin with shell, lifting door and latch contacts */
export namespace AutoMovieArchetypeOverheadBin {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Authored inputs of one OverheadBin construction. */
  export interface IInput {
    readonly [key: string]: unknown;
    readonly width?: Measure;
    readonly height?: Measure;
    readonly depth?: Measure;
    readonly wall?: Measure;
    readonly cornerRadius?: Measure;
    readonly doorTravel?: Measure;
    readonly bulge?: Measure;
    readonly mountHeight?: Measure;
    readonly latchWidth?: Measure;
    readonly latchHeight?: Measure;
    readonly latchDepth?: Measure;
    readonly latchTravel?: Measure;
    readonly mass?: Measure;
    readonly build?: Readonly<Record<string, unknown>>;
    readonly drawings?: Readonly<Record<string, unknown>>;
    readonly colors?: Readonly<Record<string, string>>;
  }

  /** Accepted authoring inputs. */
  export type IPartParams = IInput;

  /** Overhead luggage bin with shell, lifting door and latch contacts */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareOverheadBinPart(input);
  }
}
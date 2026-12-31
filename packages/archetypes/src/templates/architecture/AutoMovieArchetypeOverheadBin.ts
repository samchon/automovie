import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { OVERHEAD_BIN_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeOverheadBin/OVERHEAD_BIN_CONSTANTS";
const { OVERHEAD_BIN_BUILD, OVERHEAD_BIN_COLORS, OVERHEAD_BIN_REFERENCE, OVERHEAD_BIN_UNITS } = OVERHEAD_BIN_CONSTANTS;
import { declareOverheadBinPart } from "../../internal/templates/AutoMovieArchetypeOverheadBin/declareOverheadBinPart";

/** Declares an aircraft/cabin overhead luggage bin with latched bulging door. */
export namespace AutoMovieArchetypeOverheadBin {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Dimension = keyof typeof OVERHEAD_BIN_UNITS;
  export type AuthoredDimension = Dimension;
  export type Colored = keyof typeof OVERHEAD_BIN_COLORS;
  export type Affordance = "mouth" | "inside" | "doorHinge" | "latch" | "latchFace";
  export interface IBuild { readonly release: number }
  export const BUILD: Readonly<IBuild> = OVERHEAD_BIN_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = OVERHEAD_BIN_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = OVERHEAD_BIN_UNITS;
  export const REFERENCE = OVERHEAD_BIN_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly build?: Partial<IBuild>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export type IInput = IPartParams;

  /** Declare an overhead luggage bin as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareOverheadBinPart(params);
  }
}

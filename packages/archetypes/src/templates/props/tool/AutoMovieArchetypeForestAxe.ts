import { FOREST_AXE_REFERENCE } from "../../../internal/templates/forestAxe/FOREST_AXE_REFERENCE";
import { FOREST_AXE_COLORS } from "../../../internal/templates/forestAxe/FOREST_AXE_COLORS";
import { FOREST_AXE_UNITS } from "../../../internal/templates/forestAxe/FOREST_AXE_UNITS";
import type { IAutoMovieModelBand, AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMovieModelValue, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareForestAxePart } from "../../../internal/templates/forestAxe/declareForestAxePart";

/** Declares a forest axe. */
export namespace AutoMovieArchetypeForestAxe {
  /** The affordance ids. */
  export type Affordance = "edge" | "grip";

  /** The parts that have a color of their own. */
  export type Colored = "head" | "handle";

  /** The authored colors of a forest axe. */
  export const COLORS: Readonly<Record<Colored, string>> = FOREST_AXE_COLORS;

  /** The dimensions this producer draws or derives. */
  export type Dimension =
    | "pollInset" | "edge" | "headLength" | "headThickness" | "bitThickness" | "cheekLength"
    | "bow" | "headMass" | "length" | "mass" | "handleDiameter";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = FOREST_AXE_UNITS;

  /** The published ranges of a forest axe. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {};

  /** Reference poll inset in metres. */
  export const REFERENCE: Readonly<Record<"pollInset", number>> = FOREST_AXE_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, handle and masses of a forest axe. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "headMass">, PartMeasure>>> {
    readonly handleDiameter?: PartMeasure;
    readonly handleDensity?: number;
    readonly headMass?: number;
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a forest axe standing on its head with the handle up `+Y`.
   *
   * @param params What differs from the printed axe.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareForestAxePart(params);
  }
}

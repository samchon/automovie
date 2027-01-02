import { SHOVEL_REFERENCE } from "../../../internal/templates/shovel/SHOVEL_REFERENCE";
import { SHOVEL_COLORS } from "../../../internal/templates/shovel/SHOVEL_COLORS";
import { SHOVEL_UNITS } from "../../../internal/templates/shovel/SHOVEL_UNITS";
import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareShovelPart } from "../../../internal/templates/shovel/declareShovelPart";

/** Declares a shovel with a D grip. */
export namespace AutoMovieArchetypeShovel {
  /** The affordance ids. */
  export type Affordance = "face" | "step" | "grip" | "supportGrip";

  /** The dimensions this producer draws or derives. */
  export type Dimension =
    | "width" | "crossbar" | "length" | "mass" | "shaftDiameter" | "bladeHeight" | "gripHeight"
    | "sheet" | "dish" | "step" | "forkHeight" | "armThickness" | "armDepth" | "barDiameter";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = SHOVEL_UNITS;

  /** The parts that have a color of their own. */
  export type Colored = "blade" | "shaft" | "grip";

  /** The authored colors of a shovel. */
  export const COLORS: Readonly<Record<Colored, string>> = SHOVEL_COLORS;

  /** Reference specimen measurements in metres and kilograms. */
  export const REFERENCE: Readonly<Record<"width" | "length" | "crossbar" | "shaftDiameter" | "mass", number>> = SHOVEL_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, handle and mass of a shovel. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a shovel standing on the edge of its blade with the shaft up `+Y`.
   *
   * @param params What differs from the reference shovel.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareShovelPart(params);
  }
}

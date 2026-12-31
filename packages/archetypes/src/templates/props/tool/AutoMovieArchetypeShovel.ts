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
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", crossbar: "m", length: "m", mass: "kg", shaftDiameter: "m", bladeHeight: "m",
    gripHeight: "m", sheet: "m", dish: "m", step: "m", forkHeight: "m", armThickness: "m",
    armDepth: "m", barDiameter: "m",
  };

  /** The parts that have a color of their own. */
  export type Colored = "blade" | "shaft" | "grip";

  /** The authored colors of a shovel. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    blade: "#6c7076", shaft: "#b98d5b", grip: "#b98d5b",
  };

  /** Reference specimen measurements in metres and kilograms. */
  export const REFERENCE: Readonly<Record<"width" | "length" | "crossbar" | "shaftDiameter" | "mass", number>> = {
    width: 0.22, length: 1.12, crossbar: 0.11, shaftDiameter: 0.035, mass: 2.3,
  };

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
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareShovelPart(params, REFERENCE, COLORS, UNITS);
  }
}

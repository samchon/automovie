import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareMopPart } from "../../../internal/templates/mop/declareMopPart";

/** Declares a flat mop whose pad turns on its shaft. */
export namespace AutoMovieArchetypeMop {
  /** The affordance ids. */
  export type Affordance = "face" | "tilt" | "roll" | "grip" | "upperGrip" | "lowerGrip";

  /** The author's measurements. */
  export type Dimension =
    | "width" | "length" | "mass" | "shaftDiameter" | "upperGripHeight" | "lowerGripHeight"
    | "headHeight" | "headDepth" | "swivel" | "crossSize" | "crossHeight" | "footWidth" | "footHeight";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", length: "m", mass: "kg", shaftDiameter: "m", upperGripHeight: "m",
    lowerGripHeight: "m", headHeight: "m", headDepth: "m", swivel: "degrees",
    crossSize: "m", crossHeight: "m", footWidth: "m", footHeight: "m",
  };

  /** The parts that have a color of their own. */
  export type Colored = "pad" | "joint" | "shaft";

  /** The authored colors of a flat mop. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    pad: "#d9dde2", joint: "#3f6fb0", shaft: "#b98d5b",
  };

  /** Reference specimen measurements in metres and kilograms. */
  export const REFERENCE: Readonly<Record<"width" | "length" | "shaftDiameter" | "upperGripHeight" | "lowerGripHeight" | "mass", number>> = {
    width: 0.3, length: 1.39, shaftDiameter: 0.025, upperGripHeight: 1.02, lowerGripHeight: 0.75, mass: 0.7,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, shaft and mass of a flat mop. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "crossSize" | "crossHeight" | "footWidth" | "footHeight">, PartMeasure>>> {
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a flat mop standing on its pad with the shaft up `+Y`.
   *
   * @param params What differs from the reference mop.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareMopPart(params, REFERENCE, COLORS, UNITS);
  }
}

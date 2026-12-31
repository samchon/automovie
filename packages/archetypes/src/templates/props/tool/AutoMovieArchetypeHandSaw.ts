import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareHandSawPart } from "../../../internal/templates/handSaw/declareHandSawPart";

/** Constructs a hand saw with a heel grip and a full-length edge of teeth. */
export namespace AutoMovieArchetypeHandSaw {
  /** Power `grip` across the heel and positive-Z tooth ledge as `face`. */
  export type Affordance = "face" | "grip";

  /** The dimensions a saw reads. */
  export type Dimension =
    | "bladeWidth" | "blade" | "sheet" | "toothDepth" | "cheekDiameter" | "cheekSpacing"
    | "gripDiameter" | "gripLength" | "length" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    bladeWidth: "m", blade: "m", sheet: "m", toothDepth: "m", cheekDiameter: "m",
    cheekSpacing: "m", gripDiameter: "m", gripLength: "m", length: "m", mass: "kg",
  };

  /** The parts that have a color of their own. */
  export type Colored = "blade" | "handle";

  /** The authored colors of a hand saw. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    blade: "#b9bcc0", handle: "#8a5a35",
  };

  /** Reference specimen measurements in metres and kilograms. */
  export const REFERENCE: Readonly<Record<"length" | "blade" | "bladeWidth" | "gripDiameter" | "mass", number>> = {
    length: 0.615, blade: 0.525, bladeWidth: 0.1, gripDiameter: 0.035, mass: 0.425,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, teeth, handle and mass of a hand saw. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly teeth?: number;
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a hand saw with its blade up `+Y` from the heel and its teeth toward `+Z`.
   *
   * @param params What differs from the reference saw.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHandSawPart(params, REFERENCE, COLORS, UNITS);
  }
}

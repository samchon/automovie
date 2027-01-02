import { HAND_SAW_REFERENCE } from "../../../internal/templates/handSaw/HAND_SAW_REFERENCE";
import { HAND_SAW_COLORS } from "../../../internal/templates/handSaw/HAND_SAW_COLORS";
import { HAND_SAW_UNITS } from "../../../internal/templates/handSaw/HAND_SAW_UNITS";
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
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = HAND_SAW_UNITS;

  /** The parts that have a color of their own. */
  export type Colored = "blade" | "handle";

  /** The authored colors of a hand saw. */
  export const COLORS: Readonly<Record<Colored, string>> = HAND_SAW_COLORS;

  /** Reference specimen measurements in metres and kilograms. */
  export const REFERENCE: Readonly<Record<"length" | "blade" | "bladeWidth" | "gripDiameter" | "mass", number>> = HAND_SAW_REFERENCE;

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
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHandSawPart(params);
  }
}

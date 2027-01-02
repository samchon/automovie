import { HAMMER_REFERENCE } from "../../../internal/templates/hammer/HAMMER_REFERENCE";
import { HAMMER_COLORS } from "../../../internal/templates/hammer/HAMMER_COLORS";
import { HAMMER_UNITS } from "../../../internal/templates/hammer/HAMMER_UNITS";
import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareHammerPart } from "../../../internal/templates/hammer/declareHammerPart";

/** Constructs an upright hammer with a butt grip and transverse face. */
export namespace AutoMovieArchetypeHammer {
  /** Power `grip` near the shaft butt and positive-Z head `face`. */
  export type Affordance = "face" | "grip";

  /** The dimensions a hammer reads. */
  export type Dimension =
    | "headMass" | "headHeight" | "headWidth" | "headSpan" | "peenLength" | "neckDiameter"
    | "clawGap" | "clawThickness" | "clawDrop" | "gripDiameter" | "gripLength" | "length" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = HAMMER_UNITS;

  /** The parts that have a color of their own. */
  export type Colored = "head" | "handle";

  /** The authored colors of a hammer. */
  export const COLORS: Readonly<Record<Colored, string>> = HAMMER_COLORS;

  /** Reference specimen measurements in metres and kilograms. */
  export const REFERENCE: Readonly<Record<"length" | "gripDiameter" | "mass" | "headMass", number>> = HAMMER_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Peen, sizes, handle and masses of a hammer. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "headMass">, PartMeasure>>> {
    readonly peen?: "claw" | "ball" | "plain";
    readonly headMass?: number;
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a hammer standing on its butt with the striking face toward `+Z`.
   *
   * @param params What differs from the reference hammer.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHammerPart(params);
  }
}

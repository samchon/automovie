import { SCREWDRIVER_REFERENCE } from "../../../internal/templates/screwdriver/SCREWDRIVER_REFERENCE";
import { SCREWDRIVER_COLORS } from "../../../internal/templates/screwdriver/SCREWDRIVER_COLORS";
import { SCREWDRIVER_UNITS } from "../../../internal/templates/screwdriver/SCREWDRIVER_UNITS";
import type { IAutoMovieModelBand, AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMovieModelValue, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareScrewdriverPart } from "../../../internal/templates/screwdriver/declareScrewdriverPart";

/** Constructs an axial screwdriver with a round handle and shank tip. */
export namespace AutoMovieArchetypeScrewdriver {
  /** Round power `grip` and axial `face` at the positive-Y shank tip. */
  export type Affordance = "face" | "grip";

  /** The dimensions a screwdriver reads. */
  export type Dimension =
    | "blade" | "shankDiameter" | "tipLength" | "tipThickness" | "tipWidth" | "tipEdge"
    | "gripDiameter" | "gripLength" | "length" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = SCREWDRIVER_UNITS;

  /** The published figures of a screwdriver. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {};

  /** The parts that have a color of their own. */
  export type Colored = "shank" | "handle";

  /** The authored colors of a screwdriver. */
  export const COLORS: Readonly<Record<Colored, string>> = SCREWDRIVER_COLORS;

  /** Reference handle grip diameter. */
  export const REFERENCE: Readonly<Record<"gripDiameter", number>> = SCREWDRIVER_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Point, sizes, handle and mass of a screwdriver. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly tip?: "cross" | "slot";
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a screwdriver standing on its butt with the point at the top.
   *
   * @param params What differs from the reference screwdriver.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareScrewdriverPart(params);
  }
}

import { SCULPTING_STAND_REFERENCE } from "../../internal/templates/sculptingstand/SCULPTING_STAND_REFERENCE";
import { SCULPTING_STAND_COLORS } from "../../internal/templates/sculptingstand/SCULPTING_STAND_COLORS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareSculptingStandPart } from "../../internal/templates/sculptingstand/declareSculptingStandPart";

/** Declares a sculptor's stand with a turning disc. */
export namespace AutoMovieArchetypeSculptingStand {
  /** The public places and control: `turn`, `top` and `edge`. */
  export type Affordance = "turn" | "top" | "edge";

  /** Measurements in metres except `mass` in kilograms. */
  export type Dimension =
    | "height"
    | "discDiameter"
    | "discThickness"
    | "columnDiameter"
    | "baseDiameter"
    | "baseThickness"
    | "rimLength"
    | "mass";

  /** The measurements; only `rimLength` may be left out. */
  export interface IMeasures
    extends Readonly<Record<Exclude<Dimension, "rimLength">, number>> {
    readonly rimLength?: number;
  }

  /** What of the stand has a colour of its own. */
  export type Colored = "base" | "column" | "disc";

  /** The authored default colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = SCULPTING_STAND_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    height: "m",
    discDiameter: "m",
    discThickness: "m",
    columnDiameter: "m",
    baseDiameter: "m",
    baseThickness: "m",
    rimLength: "m",
    mass: "kg",
  };

  /** One standing layout whose sizes an author can state over. */
  export const REFERENCE: IMeasures = SCULPTING_STAND_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes and mass of a sculptor's stand. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a sculptor's stand upright on the origin.
   *
   * `turn` turns the wooden disc without limit, with `top` on it and `edge` at `+Z`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSculptingStandPart(params);
  }
}

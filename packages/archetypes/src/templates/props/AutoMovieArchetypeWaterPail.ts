import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { WATER_PAIL_CONSTANTS } from "../../internal/templates/water-pail/WATER_PAIL_CONSTANTS";
import { declareWaterPailPart } from "../../internal/templates/water-pail/declareWaterPailPart";

/**
 * Declares a tapered round water pail / bucket with an open rim and a hinged
 * bail carrying handle.
 */
export namespace AutoMovieArchetypeWaterPail {
  /** Named sites and controls: `base`, `inside`, `mouth`, `rim`, `grip` and the `bail` hinge. */
  export type Affordance = "base" | "inside" | "mouth" | "rim" | "grip" | "bail";

  /** Authored dimensions, metres except `bailSwing` in degrees and `mass` in kilograms. */
  export type Dimension = keyof typeof WATER_PAIL_CONSTANTS.units;

  /** Coloured parts of the pail. */
  export type Colored = keyof typeof WATER_PAIL_CONSTANTS.colors;

  /** Default colours as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = WATER_PAIL_CONSTANTS.colors;

  /** Unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = WATER_PAIL_CONSTANTS.units;

  /** Reference dimensions of a standard water pail. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = WATER_PAIL_CONSTANTS.reference;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Authored sizes, colours and optional explicit mass of a water pail. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a water pail standing on the origin with an upright hinged `bail`
   * handle along `X` (swings toward `+Z` / `-Z`) and `base`, `inside`, `mouth`,
   * `rim`, and `grip` sites.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareWaterPailPart(params);
  }
}

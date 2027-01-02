import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { HAND_PUMP_CONSTANTS } from "../../internal/templates/hand-pump/HAND_PUMP_CONSTANTS";
import { declareHandPumpPart } from "../../internal/templates/hand-pump/declareHandPumpPart";

/**
 * Declares a manual hand water pump with a flanged column, forward pouring
 * spout and articulated lever hinge.
 */
export namespace AutoMovieArchetypeHandPump {
  /** Named sites and controls: `base`, `spout`, `leverGrip` and the `lever` hinge. */
  export type Affordance = "base" | "spout" | "leverGrip" | "lever";

  /** Authored dimensions, metres except `leverStroke` in degrees and `mass` in kilograms. */
  export type Dimension = keyof typeof HAND_PUMP_CONSTANTS.units;

  /** Coloured parts of the pump. */
  export type Colored = keyof typeof HAND_PUMP_CONSTANTS.colors;

  /** Default colours as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = HAND_PUMP_CONSTANTS.colors;

  /** Unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = HAND_PUMP_CONSTANTS.units;

  /** Reference dimensions of a yard hand water pump. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = HAND_PUMP_CONSTANTS.reference;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Authored sizes, colours and optional explicit mass of a manual hand pump. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a manual hand water pump standing on the origin with its pouring
   * `spout` toward `+Z` and hinged `lever` (with `leverGrip`) toward `-Z`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHandPumpPart(params);
  }
}

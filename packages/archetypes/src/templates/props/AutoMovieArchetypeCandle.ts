import { CANDLE_REFERENCE } from "../../internal/templates/candle/CANDLE_REFERENCE";
import { CANDLE_COLORS } from "../../internal/templates/candle/CANDLE_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCandlePart } from "../../internal/templates/candle/declareCandlePart";

/** Declares an upright candle with a precision grip and a wick light socket. */
export namespace AutoMovieArchetypeCandle {
  /** The parts that have a colour of their own. */
  export type Colored = "wax" | "wick";

  /** A candle's authored default colours. */
  export const COLORS: Readonly<Record<Colored, string>> = CANDLE_COLORS;

  /** Reference specimen measurements in metres and kilograms. */
  export const REFERENCE: Readonly<{
    length: number;
    diameter: number;
    mass: number;
  }> = CANDLE_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes and mass of a candle. */
  export interface IPartParams {
    /** Overall height with the wick, metres. */
    readonly length?: PartMeasure;
    /** Diameter of the wax, metres. */
    readonly diameter?: PartMeasure;
    /** Length of the wick above the wax, metres; 0.006 when absent. */
    readonly wick?: PartMeasure;
    /** Diameter of the wick, metres; 0.002 when absent. */
    readonly wire?: PartMeasure;
    /** Mass, kilograms. Absent, the reference has its own mass and authored sizes weigh by matter. */
    readonly kg?: number;
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a candle standing on the origin.
   *
   * It has `grip` round the wax and `light` at the end of the wick.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCandlePart(params);
  }
}

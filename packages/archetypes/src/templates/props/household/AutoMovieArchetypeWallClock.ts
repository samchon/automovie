import { WALL_CLOCK_REFERENCE } from "../../../internal/templates/wallClock/WALL_CLOCK_REFERENCE";
import { WALL_CLOCK_COLORS } from "../../../internal/templates/wallClock/WALL_CLOCK_COLORS";
import { WALL_CLOCK_UNITS } from "../../../internal/templates/wallClock/WALL_CLOCK_UNITS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareWallClockPart } from "../../../internal/templates/wallClock/declareWallClockPart";

/** Declares a wall clock with three geared hands. */
export namespace AutoMovieArchetypeWallClock {
  /** Places and controls. */
  export type Affordance = "secondHand" | "minuteHand" | "hourHand" | "wall";

  /** The measurements, metres except where stated. */
  export type Dimension =
    | "diameter"
    | "depth"
    | "rim"
    | "hourLength"
    | "minuteLength"
    | "secondLength"
    | "handThickness"
    | "mass"
    | Lesser;

  /** The sizes an author may leave to a share of the greater ones, metres. */
  export type Lesser =
    | "dialHeight"
    | "markLength"
    | "markWidth"
    | "hourWidth"
    | "minuteWidth"
    | "secondWidth"
    | "handGap"
    | "arborDiameter";

  /** The measurements, the lesser ones optional. */
  export type IMeasures = Readonly<
    Record<Exclude<Dimension, Lesser>, number> & Partial<Record<Lesser, number>>
  >;

  /** What of the clock has a colour of its own. */
  export type Colored = "case" | "dial" | "arbor" | "marks" | "hour" | "minute" | "second";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = WALL_CLOCK_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = WALL_CLOCK_UNITS;

  /** One layout. Its sizes are estimates. */
  export const REFERENCE: IMeasures = WALL_CLOCK_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes and mass of a wall clock. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a wall clock about its axle on the wall, `+Y` toward twelve and `+Z` out of the dial.
   *
   * @param params What differs from {@link REFERENCE}.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareWallClockPart(params);
  }
}

import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareWallClockPart } from "../../../internal/household-parts/declareWallClockPart";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import { WALL_CLOCK_COLORS } from "../../../internal/wall-clock/WALL_CLOCK_COLORS";
import { WALL_CLOCK_REFERENCE } from "../../../internal/wall-clock/WALL_CLOCK_REFERENCE";
import { WALL_CLOCK_UNITS } from "../../../internal/wall-clock/WALL_CLOCK_UNITS";
import { createWallClockArchetype } from "../../../internal/wall-clock/createWallClockArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a wall clock with three geared hands. */
export namespace AutoMovieArchetypeWallClock {
  /**
   * Declare a round wall clock whose second hand drives the minute and the
   * hour hand.
   *
   * The origin is the axle where it meets the wall, `+Y` runs toward twelve
   * and `+Z` out of the dial. At rest all three hands point to twelve. A
   * positive turn runs clockwise as seen from the front.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeWallClock.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWallClock.Affordance,
    AutoMovieArchetypeWallClock.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createWallClockArchetype(physical, seed),
      detail,
      FITTING_DETAILS.wallClock,
    );
  }

  /**
   * Places and controls:
   *
   * - `secondHand`: the motor, turning without limit, 6 degrees a second.
   * - `minuteHand`: one sixtieth of `secondHand`.
   * - `hourHand`: one twelfth of `minuteHand`, a 720th of `secondHand`.
   * - `wall`: the back, which lies on the wall.
   */
  export type Affordance = "secondHand" | "minuteHand" | "hourHand" | "wall";

  /**
   * The measurements, metres except where stated:
   *
   * - `diameter`: the case across.
   * - `depth`: the case from the wall to its face.
   * - `rim`: the case's ring around the dial, seen from the front.
   * - `hourLength`: the hour hand from the axle to its tip.
   * - `minuteLength`: the minute hand from the axle to its tip.
   * - `secondLength`: the second hand from the axle to its tip.
   * - `handThickness`: a hand and an hour's mark.
   * - `mass`: the whole clock, kilograms.
   *
   * Those of {@link Lesser} follow an estimated share where they are left out.
   */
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

  /**
   * The sizes an author may leave to a share of the greater ones, metres:
   *
   * - `dialHeight`: the dial's face off the wall.
   * - `markLength` and `markWidth`: the mark at each hour.
   * - `hourWidth`, `minuteWidth` and `secondWidth`: the hands across.
   * - `handGap`: the clear space from the dial to the first hand and from one
   *   hand to the next.
   * - `arborDiameter`: the arbor all three hands sit on.
   */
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
    Record<Exclude<Dimension, Lesser>, number> &
      Partial<Record<Lesser, number>>
  >;

  /** Source location, optional scene ID and the measurements. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & IMeasures & {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `wallClock`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /** What of the clock has a colour of its own. */
  export type Colored = keyof typeof WALL_CLOCK_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = WALL_CLOCK_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WALL_CLOCK_UNITS;

  /** One layout to pass to {@link create}; its sizes are estimates. */
  export const REFERENCE: IMeasures = WALL_CLOCK_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes and mass of a wall clock. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass, kilograms. Absent, the clock of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /**
   * Declare a wall clock about its axle on the wall, `+Y` toward twelve and `+Z` out of the dial.
   *
   * All three hands rest at twelve and turn clockwise without limit: `secondHand` drives
   * `minuteHand` and `hourHand` through their gears. The site `wall` is its back.
   *
   * @param params What differs from {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWallClockPart(params, REFERENCE);
  }
}

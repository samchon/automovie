import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareStageCarriagePart } from "../../internal/gun-carriage-parts/declareStageCarriagePart";
import { declareStageWheelPart } from "../../internal/gun-carriage-parts/declareStageWheelPart";
import type { IObjectPart } from "../../internal/object-parts/IObjectPart";

/** Declares a wheeled carriage that carries a stage prop, on wheels that can be replaced. */
export namespace AutoMovieArchetypeStageCarriage {
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a body is made of. */
  export type Matter = IObjectPart.Matter;

  /** The sizes of a spoked wheel, metres. */
  export interface IWheelParams {
    /** Its rolling radius. */
    readonly radius: Measure;

    /** Radius of the hole for the axle. */
    readonly boreRadius: Measure;

    /** Width of its tread. */
    readonly width: Measure;

    /** The nave's radius; three times the bore's when absent. */
    readonly naveRadius?: Measure;

    /** The nave's length along the axle; three times the tread's width when absent. */
    readonly naveLength?: Measure;

    /** A spoke's radius; a quarter of the tread's width when absent. */
    readonly spokeRadius?: Measure;

    /**
     * How many spokes it has; 14 when absent.
     *
     * @type uint32
     * @minimum 1
     */
    readonly spokes?: number;

    /** Its measured mass, kilograms; by its matter when absent. */
    readonly kg?: number;
  }

  /** A two-wheeled carriage with a cradle that tilts and carries a detachable prop; metres. */
  export interface ICarriageParams {
    /** Between the middles of the wheels. */
    readonly track: Measure;

    /** Radius of the axle, which a wheel's bore takes. */
    readonly axleRadius: Measure;

    /** The chassis across, upright and along `Z`, its middle at the axle. */
    readonly chassisWidth: Measure;
    readonly chassisHeight: Measure;
    readonly chassisLength: Measure;

    /** The cradle upright and along `Z`, as wide as the chassis. */
    readonly cradleHeight: Measure;
    readonly cradleLength: Measure;

    /** The cradle's measured mass, kilograms; one part of the rest of `kg` when absent. */
    readonly cradleKg?: Measure;

    /** How far the cradle's front sinks, below 0, and rises, degrees. */
    readonly elevationRange: readonly [Measure, Measure];

    /** Rolling radius and tread width of both wheels. */
    readonly wheelRadius: Measure;
    readonly wheelWidth: Measure;

    /**
     * The two wheels, each a part of its own mass whose port `base` is its middle with its axle
     * along `+Y`, and which has the site `rim`. {@link wheel} declares one.
     */
    readonly leftWheel: IAutoMoviePart | IAutoMoviePartUse;
    readonly rightWheel: IAutoMoviePart | IAutoMoviePartUse;

    /** Matter of the chassis; wood when absent. */
    readonly chassisMatter?: Matter;

    /** Matter of the cradle; steel when absent. */
    readonly cradleMatter?: Matter;

    /** Matter of both treads; iron when absent. */
    readonly treadMatter?: Matter;

    /** How far the rolling tread stays from each edge of a wheel; 1 cm when absent. */
    readonly shoulder?: Measure;

    /**
     * A thing shown on top of the chassis's front end, such as a plaque that weighs nothing. Its
     * port `base` comes there.
     */
    readonly displayTrim?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the whole, kilograms. The chassis takes what the measured parts leave of it.
     * Absent, what has no mass of its own weighs by its matter.
     */
    readonly kg?: number;
  }

  /**
   * Declare a spoked wheel about its own middle, its axle along `+Y`, with the grip `rim`.
   *
   * @param params Its sizes.
   */
  export function wheel(params: IWheelParams): IAutoMoviePartAssembly {
    return declareStageWheelPart(params);
  }

  /**
   * Declare a carriage on the ground under its axle, its front toward `+Z`.
   *
   * `leftSpin` and `rightSpin` roll each wheel forward on its band `leftRoad` or `rightRoad`, and
   * `elevation` raises the cradle's front. The port `propMount` on the cradle takes a prop. A
   * crew takes it at `trailGrip`, `elevatingGrip`, `leftRim` and `rightRim`.
   *
   * @param params Its sizes, its wheels and what it carries.
   */
  export function create(params: ICarriageParams): IAutoMoviePartAssembly {
    return declareStageCarriagePart(params);
  }
}

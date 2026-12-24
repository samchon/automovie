import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { ESCALATOR_BANDS } from "../../../internal/passenger-conveyance/ESCALATOR_BANDS";
import { ESCALATOR_UNITS } from "../../../internal/passenger-conveyance/ESCALATOR_UNITS";
import { createEscalatorArchetype } from "../../../internal/passenger-conveyance/createEscalatorArchetype";
import { treadEscalatorArchetype } from "../../../internal/passenger-conveyance/treadEscalatorArchetype";

/**
 * Creates a deterministic escalator fixture and exposes its construction
 * parameters.
 */
export namespace AutoMovieArchetypeEscalator {
  /**
   * An escalator between two floors: a lower landing at `y = 0` before the
   * lower comb, horizontal steps, a lower transition curve, the inclined run,
   * an upper transition curve, horizontal steps and the upper comb with its
   * landing at `y = rise`.
   *
   * The lower comb line lies across `x` at `z = 0` and the step band rises
   * toward `+Z`. The model draws the fixed structure: landing plates, the step
   * band's coarse top surface and the two handrails. The steps that move are a
   * separate rigid model, `AutoMovieArchetypeEscalator.tread`, and `moving`
   * clears their place in this one.
   *
   * The inclination and the speed rating are KONE's offered values, unless the
   * author states an incline and transitions of their own. EN 115-1
   * allows 35 degrees only up to a 6 m rise at 0.5 m/s, and a rating above 0.5
   * m/s only up to 30 degrees. The rating and the rise set the number of
   * horizontal steps and the transition radii by EN 115-1 as KONE states it.
   *
   * @param params Fixed dimensions, the inclination and the speed rating or the
   *   author's transitions.
   * @param seed The seed for any unfixed dimension.
   * @returns The model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeEscalator.IParams,
    seed: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeEscalator.Affordance,
    AutoMovieArchetypeEscalator.Dimension
  > {
    return createEscalatorArchetype(params, seed);
  }

  /**
   * The affordance ids. The steps rise toward `+Z` from the lower comb at `Z =
   * 0`:
   *
   * - `lowerLanding`: the fixed floor plate before the lower comb, an unrotated
   *   surface frame at `y = 0` with `+Y` up, the step band's `width` across and
   *   the landing depth along `-Z`, where a rider waits and steps on.
   * - `upperLanding`: the fixed floor plate past the upper comb at `y = rise`,
   *   the same `width` across and the landing depth along `+Z`, where a rider steps
   *   off.
   * - `leftHandrail`, `rightHandrail`: the handrails on `+X` and `-X`, the
   *   `railOffset` outside the steps' edges at the `handrail` height, along the lower
   *   horizontal run of steps. Each is a handle a hand grips in a power grip
   *   round its specified diameter, framed at the run's middle with `+Y` up and `+X` along
   *   `+Z`, the run's length long; any turn about it is the same grasp.
   */
  export type Affordance =
    | "lowerLanding"
    | "upperLanding"
    | "leftHandrail"
    | "rightHandrail";

  /** The dimensions drawn from bands. */
  export type Drawn = "rise" | "width" | "handrail";

  /**
   * All recorded dimensions: the drawn ones, the `incline` in degrees, and those
   * that the speed rating and the rise decide where the author states none: the
   * horizontal steps at each landing (`level`), their run (`flat`) and the two
   * transition radii in metres.
   */
  export type Dimension =
    | Drawn
    | "flat"
    | "mass"
    | "incline"
    | "level"
    | "upperRadius"
    | "lowerRadius";

  /**
   * A moving tread's affordance ids, in the tread's own frame, which the ride
   * carries along the step band:
   *
   * - `tread`: the step's top at the origin, an unrotated surface frame with `+Y`
   *   up, the step band's width across and one 0.4 m step pitch deep, where a
   *   rider stands.
   * - `leftRail`, `rightRail`: the stretch of handrail beside the step on `+X`
   *   and `-X`, at the authored offset outside its edges at the handrail's height, that moves
   *   with it. Each is a handle a hand grips in a power grip round its specified diameter,
   *   one step pitch long, with `+Y` up and `+X` along `+Z`.
   */
  export type TreadAffordance = "tread" | "leftRail" | "rightRail";

  /** A moving tread's width and depth in metres and mass in kilograms. */
  export type TreadDimension = "width" | "depth" | "handrail" | "mass";

  /** KONE's offered inclinations, degrees (KONE 5.5). */
  export type Incline = 27.3 | 30 | 35;

  /** KONE's offered rated speeds, m/s (KONE 5.4). */
  export type Speed = 0.5 | 0.65 | 0.75;

  /**
   * The dimensions an author states, with an inclination and a rated speed that
   * KONE offers or with an incline and transitions of the author's own.
   */
  export type IParams = IOfferedParams | IOwnParams;

  /** An escalator of an offered inclination and rated speed. */
  export interface IOfferedParams extends ISharedParams {
    /** Inclination in degrees. */
    incline: Incline;

    /**
     * The step band speed in m/s the escalator is built for, which decides its
     * transitions.
     */
    speed: Speed;

    /** Never present: the rated speed and the rise decide the transitions. */
    transition?: never;
  }

  /** An escalator of any incline, whose transitions the author states. */
  export interface IOwnParams extends ISharedParams {
    /**
     * Inclination in degrees.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 90
     */
    incline: number;

    /** Never present: a rated speed only decides transitions. */
    speed?: never;

    /** The level steps before each comb and the curves from them to the incline. */
    transition: ITransition;
  }

  /** How an escalator's steps go from level to the incline and back. */
  export interface ITransition {
    /**
     * The horizontal steps at each landing.
     *
     * @type uint32
     * @minimum 1
     */
    level: number;

    /**
     * Radius of the curve at the upper landing, metres.
     *
     * @exclusiveMinimum 0
     */
    upperRadius: number;

    /**
     * Radius of the curve at the lower landing, metres.
     *
     * @exclusiveMinimum 0
     */
    lowerRadius: number;
  }

  /** What every escalator's author states. */
  interface ISharedParams extends Partial<Record<Drawn, number>> {
    /** Source of the builder call. */
    location: IAutoMovieCompilerLocation;

    /** Installed mass in kilograms. */
    mass: number;

    /** Plate thickness, landing depth and rail geometry in metres. */
    plate: number;
    landing: number;
    railOffset: number;
    railDiameter: number;

    /** The scene's model identifier, `escalator` when omitted. */
    id?: string;

    /** Storey rise in metres. */
    rise: number;

    /**
     * Whether the steps are models of their own, each a `tread`. The fixed band
     * then lies under them instead of in their place. Absent, it stands for them.
     */
    moving?: boolean;
  }

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    ESCALATOR_UNITS;

  /** The drawn dimensions' bands. */
  export const BANDS: Readonly<Record<Drawn, IAutoMovieModelBand>> =
    ESCALATOR_BANDS;

  /**
   * One moving step as its own rigid model: a tread one pitch deep whose
   * `tread` surface lies at its local origin, which the step band carries, with
   * the handrail grip point above it on each side. The handrail moves with the
   * steps, so the grip keeps this offset; along the transition curves the real
   * handrail runs at its own radius, which this coarse offset does not follow.
   *
   * @param params Shared step geometry and the mass of the moving tread alone.
   */
  export function tread(
    params: ITread,
  ): IAutoMovieModelDeclaration<TreadAffordance, TreadDimension> {
    return treadEscalatorArchetype(params);
  }

  /** Fixed geometry shared with the stationary frame, with its own mass and id. */
  export interface ITread extends Pick<
    ISharedParams,
    "location" | "id" | "mass" | "plate" | "railOffset" | "railDiameter"
  > {
    width: number;
    handrail: number;
  }
}

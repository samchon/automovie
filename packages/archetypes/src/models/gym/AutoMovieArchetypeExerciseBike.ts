import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareExerciseBikePart } from "../../internal/gym-parts/declareExerciseBikePart";
import { EXERCISE_BIKE_UNITS } from "../../internal/training-apparatus/EXERCISE_BIKE_UNITS";
import { TRAINING_COLORS } from "../../internal/training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../../internal/training-apparatus/TRAINING_DRESSES";
import { createExerciseBikeArchetype } from "../../internal/training-apparatus/createExerciseBikeArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A stationary exercise bike, also called a spin bike or indoor cycle. */
export namespace AutoMovieArchetypeExerciseBike {
  /**
   * A stationary exercise bike (an indoor cycle): a frame on a floor base with
   * a saddle, a handlebar, a crank and two pedals.
   *
   * It stands with its bottom bracket over the origin and its front toward
   * `+Z`, the rider facing `+Z`. The `crank` turns both arms, the left one
   * (`+X`) straight up at rest and a positive travel pedalling forward; each
   * pedal rides it and stays level. The rider sits astride the `saddle`, behind
   * and above the bracket, and holds `leftGrip` and `rightGrip` at the
   * handlebar's ends. A `flywheel` turns with the crank at its gear's ratio, and a
   * `saddleSlide` or a `barSlide` lets the rider set the saddle or the handlebar.
   *
   * Use `detail: "high"` for a flywheel with a heavy rim, a padded saddle, rubber grips,
   * ribbed pedals and a frame of rolled tube.
   *
   * @param params The bike's sizes and what can be set on it.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeExerciseBike.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeExerciseBike.Affordance,
    AutoMovieArchetypeExerciseBike.Dimension
  > {
    const { detail, ...bike } = params;
    return dressModel(
      createExerciseBikeArchetype(bike, seed),
      detail,
      TRAINING_DRESSES.exerciseBike,
    );
  }

  /**
   * The affordance ids:
   *
   * - `seat`: the saddle, sat astride, `+Z` the way the rider faces.
   * - `leftGrip`, `rightGrip`: the handlebar's ends, taken from above.
   * - `crank`: the crank's axle, out of the left side.
   * - `leftSpindle`, `rightSpindle`: counter-rotate the pedal plates about the crank pins.
   * - `leftPedal`, `rightPedal`: the pedals, riding the crank.
   * - `flywheel`: the flywheel's axle, driven by the crank, when there is one.
   * - `saddleRise`, `barRise`: draw the post up from where it is at rest.
   * - `saddleShift`, `barShift`: slide forward, and backward by a negative travel.
   */
  export type Affordance =
    | "seat"
    | "leftGrip"
    | "rightGrip"
    | "crank"
    | "leftPedal"
    | "rightPedal"
    | "leftSpindle"
    | "rightSpindle"
    | "flywheel"
    | "saddleRise"
    | "saddleShift"
    | "barRise"
    | "barShift";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `saddleHeight`: the saddle's top above the floor, at its lowest when it rises.
   * - `handlebarHeight`: the handlebar's axis above the floor, at its lowest when
   *   it rises.
   * - `handlebarWidth`: end to end.
   * - `saddleWidth`: the saddle's.
   * - `crank`: the arm's length.
   * - `bracket`: the crank's axle above the floor.
   * - `reach`, `setback`: the handlebar ahead of the crank and the saddle behind it.
   * - `stance`: between the two crank arms.
   * - `tube`, `crankRadius`: radii of the frame's tubes and of a crank arm.
   * - `pin`: radius of the bars that slide in the posts and under the handlebar.
   * - `mass`: the whole bike's, kilograms.
   * - `length`, `width`: the floor base's.
   * - `flywheelDiameter`, `flywheelThickness`, `flywheelAhead`, `flywheelRatio`,
   *   `flywheelMass`, `stay`: the flywheel's, as `IFlywheel` names them.
   * - `saddleRise`, `saddleShift`, `barRise`, `barShift`: how far each slides.
   */
  export type Dimension =
    | "saddleHeight"
    | "handlebarHeight"
    | "handlebarWidth"
    | "saddleWidth"
    | "crank"
    | "bracket"
    | "reach"
    | "setback"
    | "stance"
    | "grip"
    | "hand"
    | "pedalWidth"
    | "pedalDepth"
    | "pedalThickness"
    | "saddleDepth"
    | "saddleThickness"
    | "baseHeight"
    | "tube"
    | "crankRadius"
    | "mass"
    | "length" | "width"
    | "flywheelDiameter" | "flywheelThickness" | "flywheelAhead" | "flywheelRatio" | "flywheelMass" | "stay"
    | "saddleRise" | "saddleShift" | "barRise" | "barShift" | "pin";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = EXERCISE_BIKE_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `frame`, `base`: the posts and tubes, and what they stand on.
   * - `alloy`: the pins that slide out of the posts, and the cranks.
   * - `flywheel`, `saddle`, `handlebar`, `pedals`: each its own.
   */
  export type Colored = "alloy" | "base" | "flywheel" | "saddle" | "handlebar" | "pedals" | "frame";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TRAINING_COLORS.exerciseBike;

  /**
   * The parameters. The base and the mass are a Peloton Bike's where the author
   * states none.
   */
  export interface IParams
    extends Record<
        Exclude<Dimension, "mass" | "length" | "width" | "stay" | "flywheelDiameter" | "flywheelThickness" | "flywheelAhead"
          | "flywheelRatio" | "flywheelMass" | "saddleRise" | "saddleShift" | "barRise" | "barShift" | "pin">,
        number
      >,
      Partial<Record<"mass" | "length" | "width", number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** The flywheel the crank drives; none when absent. */
    flywheel?: IFlywheel;

    /** How the saddle is set to the rider; it stays where it is when absent. */
    saddleSlide?: ISlide;

    /** How the handlebar is set to the rider; it stays where it is when absent. */
    barSlide?: ISlide;

    /** Radius of the bars that slide, metres; four fifths of `tube` when absent. */
    pin?: number;

    /** The model's id, unique in a scene; `exerciseBike` when absent. */
    id?: string;
  }

  /** A flywheel between two stays, metres unless stated. */
  export interface IFlywheel {
    /** Across its rim. */
    diameter: number;

    /** Along its axle. */
    thickness: number;

    /** Its axle's place ahead of the crank's, at the same height. */
    ahead: number;

    /** Its turns for one turn of the crank. */
    ratio: number;

    /** Its weight, kilograms, a part of the bike's. */
    mass: number;

    /** Radius of the two tubes that hold it. */
    stay: number;
  }

  /** How far a saddle or a handlebar can be set, metres. */
  export interface ISlide {
    /** Up from its place at rest; it does not rise when absent. */
    rise?: number;

    /** Forward and as far backward; it does not slide when absent. */
    shift?: number;
  }

  /** Every size is stated or the reference bike's, so no dimension has a band. */
  export const BANDS = {} as const;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    saddleHeight: 0.925,
    handlebarHeight: 1.075,
    handlebarWidth: 0.5,
    saddleWidth: 0.16,
    crank: 0.17,
    bracket: 0.3,
    reach: 0.45,
    setback: 0.2,
    stance: 0.16,
    grip: 0.03,
    hand: 0.12,
    pedalWidth: 0.09,
    pedalDepth: 0.08,
    pedalThickness: 0.02,
    saddleDepth: 0.26,
    saddleThickness: 0.03,
    baseHeight: 0.06,
    tube: 0.025,
    crankRadius: 0.01,
    flywheel: {
      diameter: 0.4,
      thickness: 0.02,
      ahead: 0.22,
      ratio: 4,
      mass: 17,
      stay: 0.01,
    },
    saddleSlide: { rise: 0.2, shift: 0.05 },
    barSlide: { rise: 0.15, shift: 0.04 },
  } as const;

  /** An exercise bike as one part, metres and kilograms. */
  export interface IPartParams {
    readonly saddleHeight?: PartMeasure;
    readonly handlebarHeight?: PartMeasure;
    readonly handlebarWidth?: PartMeasure;
    readonly saddleWidth?: PartMeasure;
    readonly crank?: PartMeasure;
    readonly bracket?: PartMeasure;
    readonly reach?: PartMeasure;
    readonly setback?: PartMeasure;
    readonly stance?: PartMeasure;
    readonly grip?: PartMeasure;
    readonly hand?: PartMeasure;
    readonly pedalWidth?: PartMeasure;
    readonly pedalDepth?: PartMeasure;
    readonly pedalThickness?: PartMeasure;
    readonly saddleDepth?: PartMeasure;
    readonly saddleThickness?: PartMeasure;
    readonly baseHeight?: PartMeasure;
    readonly tube?: PartMeasure;
    readonly crankRadius?: PartMeasure;
    readonly length?: PartMeasure;
    readonly width?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly pin?: PartMeasure;
    readonly flywheel?: Readonly<{
      readonly diameter: PartMeasure;
      readonly thickness: PartMeasure;
      readonly ahead: PartMeasure;
      readonly ratio: PartMeasure;
      readonly mass: PartMeasure;
      readonly stay: PartMeasure;
    }>;
    readonly saddleSlide?: Readonly<{
      readonly rise?: PartMeasure;
      readonly shift?: PartMeasure;
    }>;
    readonly barSlide?: Readonly<{
      readonly rise?: PartMeasure;
      readonly shift?: PartMeasure;
    }>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a stationary exercise bike as one part with counter-rotating pedals and optional
   * geared flywheel and adjustable saddle/handlebar posts.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareExerciseBikePart(params);
  }
}

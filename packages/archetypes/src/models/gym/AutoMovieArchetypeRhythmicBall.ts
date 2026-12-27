import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { declareRhythmicBallPart } from "../../internal/gym-parts/declareRhythmicBallPart";
import { RHYTHMIC_BALL_BANDS } from "../../internal/training-apparatus/RHYTHMIC_BALL_BANDS";
import { RHYTHMIC_BALL_UNITS } from "../../internal/training-apparatus/RHYTHMIC_BALL_UNITS";
import { TRAINING_COLORS } from "../../internal/training-apparatus/TRAINING_COLORS";
import { createRhythmicBallArchetype } from "../../internal/training-apparatus/createRhythmicBallArchetype";

/** The rubber ball of rhythmic gymnastics. */
export namespace AutoMovieArchetypeRhythmicBall {
  /**
   * A rubber ball for rhythmic gymnastics, filled with air: its mass lies in its
   * skin. It rests at the origin.
   * `grip` gives throws and catches its centre and diameter. `push` marks the
   * lower pole where the upward-facing hand can bear the ball in a held pose.
   *
   * @param params The ball's mass, any other diameter, and its measured squeeze
   *   and rebound.
   * @param seed Draws a diameter left out from the norm's band.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeRhythmicBall.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRhythmicBall.Affordance,
    AutoMovieArchetypeRhythmicBall.Dimension
  > {
    return createRhythmicBallArchetype(params, seed);
  }

  /* The rhythmic ball dimensions and its handling contacts. */
  /**
   * The affordance ids:
   *
   * - `grip`: the ball's centre, one radius above the floor, an unrotated frame
   *   where a hand closes round the ball's whole diameter; any turn is the same
   *   grasp.
   * - `push`: the ball's lowest point at the model's origin, where it rests on an
   *   open palm. Its `+Y` points down, out of the ball.
   */
  export type Affordance = "grip" | "push";

  /** Diameter in metres and mass in kilograms. */
  export type Dimension = "diameter" | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `ball`: all of it.
   */
  export type Colored = "ball";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TRAINING_COLORS.rhythmicBall;

  /** The parameters: the ball's mass and what else its author states. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** Kilograms. A competition ball weighs 400 g or more (World Gymnastics, RG 4). */
    mass: number;

    /** How deep the ball sinks under a measured load; rigid when absent. */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /** A measured drop and the height it comes back to; rubber's own when absent. */
    rebound?: IRebound;

    /** Model id, defaulting to the producer id. */
    id?: string;
  }

  /** One drop onto a hard floor, both heights in metres. */
  export interface IRebound {
    /** The height it is let go from. */
    drop: number;

    /** The height it comes back to. */
    rise: number;
  }

  /** Units shared by all admitted dimensions and bands. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RHYTHMIC_BALL_UNITS;

  /** The norm's diameters. It names only a least mass, which is no band. */
  export const BANDS: Readonly<Record<"diameter", IAutoMovieModelBand>> =
    RHYTHMIC_BALL_BANDS;

  /** Reference ball mass in kilograms. */
  export const REFERENCE = { mass: 0.41 } as const;

  /** A ball that is one part, metres and kilograms. */
  export interface IPartParams {
    readonly diameter?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;

    /** Surface of the ball in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a rhythmic gymnastics ball as one part that rests with its lowest point on `base`.
   *
   * A hand closes on it at `grip`, its centre, or bears it from below at `push`, its lowest
   * point, whose `+Y` runs down out of the ball. `top` is its highest point.
   *
   * @param params The sizes; the diameter is the middle of the norm's range when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRhythmicBallPart(params);
  }
}

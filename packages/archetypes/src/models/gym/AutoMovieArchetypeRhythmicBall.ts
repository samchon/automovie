import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { RHYTHMIC_BALL_BANDS } from "../../internal/training-apparatus/RHYTHMIC_BALL_BANDS";
import { RHYTHMIC_BALL_UNITS } from "../../internal/training-apparatus/RHYTHMIC_BALL_UNITS";
import { createRhythmicBallArchetype } from "../../internal/training-apparatus/createRhythmicBallArchetype";

/** Constructs the rhythmic ball archetype from its recipe. */
export namespace AutoMovieArchetypeRhythmicBall {
  /**
   * A rubber competition ball for rhythmic gymnastics. It rests at the origin.
   * `grip` gives throws and catches its centre and diameter. `palm` marks the
   * lower pole where the upward-facing hand can bear the ball in a held pose.
   *
   * @param params Measurements and source for this specimen.
   * @param seed Selects remaining catalogue or regulation dimensions.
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
   * - `palm`: the ball's lowest point at the model's origin, where it rests on an
   *   open palm. Its `+Y` points down, out of the ball.
   */
  export type Affordance = "grip" | "palm";

  /** Diameter in metres and mass in kilograms. */
  export type Dimension = "diameter" | "mass";

  /** Fixed dimensions and the scene model id. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    mass: number;
    /** Model id, defaulting to the producer id. */
    id?: string;
  }

  /** Units shared by all admitted dimensions and bands. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RHYTHMIC_BALL_UNITS;

  /** Official diameter band. The rules specify only a lower mass limit. */
  export const BANDS: Readonly<Record<"diameter", IAutoMovieModelBand>> =
    RHYTHMIC_BALL_BANDS;
}

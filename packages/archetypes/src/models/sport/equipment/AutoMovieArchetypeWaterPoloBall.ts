import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { WATER_POLO_BALL_BANDS } from "../../../internal/ball-equipment/WATER_POLO_BALL_BANDS";
import { WATER_POLO_BALL_UNITS } from "../../../internal/ball-equipment/WATER_POLO_BALL_UNITS";
import { createWaterPoloBallArchetype } from "../../../internal/ball-equipment/createWaterPoloBallArchetype";

/** Constructs the water polo ball archetype from its recipe. */
export namespace AutoMovieArchetypeWaterPoloBall {
  /**
   * A single water polo ball within the senior men's regulation size band. The
   * sphere's origin is its physical centre. That point is available to the
   * single-hand ball-custody and shot-resolution owners. The prop models the
   * ball's shape and mass for staging.
   *
   * @param params Scene identity and optional regulation dimensions.
   * @param seed Supply a seed for any unfixed choices or measurements.Draws free dimensions within their bands.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeWaterPoloBall.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWaterPoloBall.Affordance,
    AutoMovieArchetypeWaterPoloBall.Dimension
  > {
    return createWaterPoloBallArchetype(params, seed);
  }

  /* Physical circumference and mass and the spherical grip sites. */
  /**
   * The affordance ids:
   *
   * - `grip`: the ball's centre at the model's origin, an unrotated frame where
   *   one hand palms the ball in a power grip round its whole diameter. A
   *   player holds, throws and catches the ball with one hand here, and any
   *   turn is the same grasp.
   * - `top`: the ball's highest point, one radius above its centre, an unrotated
   *   frame with `+Y` up.
   */
  export type Affordance = "grip" | "top";
  /** Ball circumference and weight. */
  export type Dimension = "circumference" | "mass";
  /** Scene identity and optional fixes within the size and mass bands. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    /** Scene subject id. */
    id?: string;
  }
  /** Units of the cited regulation dimensions. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = WATER_POLO_BALL_UNITS;
  /** Regulation circumference for the senior men's game and regulation mass. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    WATER_POLO_BALL_BANDS;
}

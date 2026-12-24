import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { WATER_POLO_GOAL_BANDS } from "../../../internal/field-and-court/WATER_POLO_GOAL_BANDS";
import { WATER_POLO_GOAL_BUILD } from "../../../internal/field-and-court/WATER_POLO_GOAL_BUILD";
import { WATER_POLO_GOAL_UNITS } from "../../../internal/field-and-court/WATER_POLO_GOAL_UNITS";
import { createWaterPoloGoalArchetype } from "../../../internal/field-and-court/createWaterPoloGoalArchetype";

/** Constructs the water polo goal archetype from its recipe. */
export namespace AutoMovieArchetypeWaterPoloGoal {
  /**
   * One floating water polo goal for deep water. The front of the aperture is Z
   * = 0, the waterline is Y = 0 and the playing area lies along +Z. The
   * recorded goal mouth is the inside opening from water to crossbar, without
   * counting the posts or the net. Frame and aperture dimensions follow the
   * federation. The net, its stays and the floats are `build`.
   *
   * @param params The pocket's depth and the goal's mass; the rules fix the rest.
   * @param seed The draw's seed.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeWaterPoloGoal.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWaterPoloGoal.Affordance,
    AutoMovieArchetypeWaterPoloGoal.Dimension
  > {
    return createWaterPoloGoalArchetype(params, seed);
  }

  /**
   * The affordance id `mouth`: the scoring opening in the goal's front plane `Z
   * = 0`, an unrotated frame at the waterline midway between the posts. The
   * opening is the inside `width` along `X` and the inside `height` from the
   * water to the crossbar, without the posts.
   */
  export type Affordance = "mouth";
  /** Inside mouth width and height, post section, cleared pocket depth and mass. */
  export type Dimension = "width" | "height" | "bar" | "depth" | "mass";

  /** The goal behind its mouth, metres and counts. */
  export interface IBuild {
    /** The net's meshes down and across. */
    rows: number;
    columns: number;

    /** The height of the net's rear edge above the water. */
    rear: number;

    /**
     * A float's width and height, its middle `out` from the post's middle and
     * `sink` below the water.
     */
    float: { width: number; height: number; out: number; sink: number };

    /** A stay's radius and the rear one's `foot` above the water. */
    stay: { radius: number; foot: number };

    /** A net cord's radius. */
    cord: number;
  }

  /** The stock build: all of it is authored. */
  export const BUILD: Readonly<IBuild> = WATER_POLO_GOAL_BUILD;

  /** The author states the pocket's depth and the mass. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;

    /**
     * The clear pocket behind the mouth, metres.
     *
     * @minimum 0.3
     */
    depth: number;

    /** The floating goal's whole mass, kilograms. */
    mass: number;

    /**
     * `published`, the rules' mouth and bars, when absent; a `specimen` is a goal
     * for a smaller pool, whose `width`, `height` and `bar` the author states.
     */
    sizes?: "published" | "specimen";

    /** Sizes in place of those of `BUILD`. */
    build?: Partial<IBuild>;

    /** The model's id, unique in a scene; `waterPoloGoal` when absent. */
    id?: string;
  }

  /** Units of each assembled reference figure. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = WATER_POLO_GOAL_UNITS;
  /** The opening and the bar section the rules fix. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    WATER_POLO_GOAL_BANDS;
}

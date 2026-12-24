import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { RACE_RAIL_LAP } from "../../../internal/track-apparatus/RACE_RAIL_LAP";
import { RACE_RAIL_UNITS } from "../../../internal/track-apparatus/RACE_RAIL_UNITS";
import { createRaceRailArchetype } from "../../../internal/track-apparatus/createRaceRailArchetype";

/** Constructs the race rail archetype from its recipe. */
export namespace AutoMovieArchetypeRaceRail {
  /**
   * A racecourse's inner rail round an oval of two straights and two half
   * circles: a top rail on posts, one every post spacing, the infield on the
   * runners' left as they run counter-clockwise.
   *
   * The oval's infield middle is the origin and its home straight runs toward
   * `+Z` on the `-X` side. `start` is the rail at the home straight's start,
   * facing the running direction.
   *
   * @param params Any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeRaceRail.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRaceRail.Affordance,
    AutoMovieArchetypeRaceRail.Dimension
  > {
    return createRaceRailArchetype(params, seed);
  }

  /**
   * The affordance id: `start`, the rail at the home straight's start, facing
   * up.
   */
  export type Affordance = "start";

  /**
   * The dimensions, metres unless stated:
   *
   * - `lap`: once round the rail, at least the full circle of `radius`; `LAP` when
   *   absent.
   * - `radius`: the rail's radius on each turn.
   * - `height`: the top rail above the ground; `post`: a post's and the rail's
   *   radius; `spacing`: from post to post along the rail.
   * - `mass`: one post and its rail, kilograms.
   */
  export type Dimension = "lap" | "radius" | "height" | "post" | "spacing" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RACE_RAIL_UNITS;

  /**
   * The lap of a rail whose author states none, metres: one mile, the main track of Churchill Downs
   * (https://en.wikipedia.org/wiki/Churchill_Downs).
   */
  export const LAP: number = RACE_RAIL_LAP;

  /** The parameters: each measurement of the rail. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    radius: number;
    height: number;
    post: number;
    spacing: number;
    mass: number;
    /** The model's id, unique in a scene; `raceRail` when absent. */
    id?: string;
  }
}

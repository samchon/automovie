import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import{ RACE_RAIL_REFERENCE } from "../../../internal/track-apparatus/RACE_RAIL_REFERENCE";
import { RACE_RAIL_UNITS } from "../../../internal/track-apparatus/RACE_RAIL_UNITS";
import { TRACK_DRESSES } from "../../../internal/track-apparatus/TRACK_DRESSES";
import { createRaceRailArchetype } from "../../../internal/track-apparatus/createRaceRailArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The white rail round a racecourse for horses. */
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
   * Use `detail: "high"` for posts under a pressed cap.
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
    const { detail, ...rail } = params;
    return dressModel(
      createRaceRailArchetype(rail, seed),
      detail,
      TRACK_DRESSES.raceRail,
    );
  }

  /**
   * The affordance id: `start`, the rail at the home straight's start, facing
   * up.
   */
  export type Affordance = "start";

  /**
   * The dimensions, metres unless stated:
   *
   * - `lap`: once round the rail, at least the full circle of `radius`; a mile
   *   when absent.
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

  /** What each size is where its author says nothing. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...RACE_RAIL_REFERENCE,
    radius: 140,
    height: 1,
    post: 0.04,
    spacing: 8,
    mass: 15,
  };

  /** The parameters: each measurement of the rail. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<"rail", string>>>;
    radius: number;
    height: number;
    post: number;
    spacing: number;
    mass: number;
    /** The model's id, unique in a scene; `raceRail` when absent. */
    id?: string;
  }
}

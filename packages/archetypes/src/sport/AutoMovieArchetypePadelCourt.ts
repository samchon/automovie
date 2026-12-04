import { AutoMovieArchetype } from "../core/AutoMovieArchetype";

import { createPadelCourtArchetype } from "../internal/sport-implements/createPadelCourtArchetype";

/** Constructs the padel court archetype from its recipe. */
export namespace AutoMovieArchetypePadelCourt {
  /**
   * A padel court at the International Padel Federation's dimensions: the
   * playing area 20 m long along Z and 10 m wide along X, divided by a net 88
   * cm high at its centre, closed at each end by a back wall 3 m high and on
   * each side by a wall 3 m high for the first 2 m from the back wall and 2 m
   * high for the next 2 m. The model's origin is the floor under the net's
   * centre.
   *
   * The walls are the glass a ball is played off; the wire mesh that closes the
   * rest of the sides is not modelled. `net` is the net's top centre, `end` and
   * `far` the middles of the two back walls' feet.
   *
   * @param params The model's id.
   * @param seed The seed; the court has no drawn dimension.
   * @returns The court.
   */
  export function create(
    params: AutoMovieArchetypePadelCourt.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<AutoMovieArchetypePadelCourt.Affordance, never> {
    return createPadelCourtArchetype(params, seed);
  }

  /* Companion types and constants of {@link AutoMovieArchetypePadelCourt.create}. */
  /**
   * `net`, the net's top centre; `end` and `far`, the middles of the two back
   * walls' feet.
   */
  export type Affordance = "net" | "end" | "far";

  /** Only the model's scene id; no dimension can be overridden. */
  export interface IParams {
    /** The model's id, unique in a scene; `padelCourt` when absent. */
    id?: string;
  }

  /** The playing area's length, metres: FIP Rules of Padel, 20 m. */
  export const LENGTH: number = 20;

  /** The playing area's width, metres: FIP Rules of Padel, 10 m. */
  export const WIDTH: number = 10;

  /** The net's height at its centre, metres: FIP Rules of Padel, 0.88 m. */
  export const NET: number = 0.88;

  /**
   * The back walls' and the first side panels' height, metres: FIP Rules of
   * Padel, 3 m.
   */
  export const WALL: number = 3;

  /** The second side panels' height, metres: FIP Rules of Padel, 2 m. */
  export const STEP: number = 2;
}

import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { PADEL_COURT_LENGTH } from "../../../internal/sport-implements/PADEL_COURT_LENGTH";
import { PADEL_COURT_NET } from "../../../internal/sport-implements/PADEL_COURT_NET";
import { PADEL_COURT_STEP } from "../../../internal/sport-implements/PADEL_COURT_STEP";
import { PADEL_COURT_WALL } from "../../../internal/sport-implements/PADEL_COURT_WALL";
import { PADEL_COURT_WIDTH } from "../../../internal/sport-implements/PADEL_COURT_WIDTH";
import { createPadelCourtArchetype } from "../../../internal/sport-implements/createPadelCourtArchetype";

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
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypePadelCourt.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePadelCourt.Affordance,
    never
  > {
    return createPadelCourtArchetype(params, seed);
  }

  /* Companion types and constants of {@link AutoMovieArchetypePadelCourt.create}. */
  /**
   * `net`, the net's top centre; `end` and `far`, the middles of the two back
   * walls' feet.
   */
  export type Affordance = "net" | "end" | "far";

  /** The author states the mass; the rules fix every dimension. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;

    /** The walls' and net's whole mass, kilograms. */
    mass: number;

    /** The model's id, unique in a scene; `padelCourt` when absent. */
    id?: string;
  }

  /** The playing area's length, metres: FIP Rules of Padel, 20 m. */
  export const LENGTH: number = PADEL_COURT_LENGTH;

  /** The playing area's width, metres: FIP Rules of Padel, 10 m. */
  export const WIDTH: number = PADEL_COURT_WIDTH;

  /** The net's height at its centre, metres: FIP Rules of Padel, 0.88 m. */
  export const NET: number = PADEL_COURT_NET;

  /**
   * The back walls' and the first side panels' height, metres: FIP Rules of
   * Padel, 3 m.
   */
  export const WALL: number = PADEL_COURT_WALL;

  /** The second side panels' height, metres: FIP Rules of Padel, 2 m. */
  export const STEP: number = PADEL_COURT_STEP;
}

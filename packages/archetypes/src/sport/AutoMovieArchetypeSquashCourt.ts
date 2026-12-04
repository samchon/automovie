import { AutoMovieArchetype } from "../core/AutoMovieArchetype";

import { createSquashCourtArchetype } from "../internal/sport-implements/createSquashCourtArchetype";

/** Constructs the squash court archetype from its recipe. */
export namespace AutoMovieArchetypeSquashCourt {
  /**
   * A singles squash court at the World Squash Federation's dimensions: the
   * floor 9.75 m long along Z and 6.4 m wide along X, the front wall at +Z
   * standing to its 4.57 m out line, the side walls falling from it to the back
   * wall's 2.13 m out line, and the tin's top 48 cm above the floor across the
   * front wall. The model's origin is the floor's centre.
   *
   * A ball is out above a wall's out line, so the walls stand to their lines:
   * what they return is in play. `front`, `back` and `tin` are the walls' and
   * the tin's centres on their faces, `t` the floor's short-line centre a rally
   * returns to.
   *
   * @param params The model's id.
   * @param seed The seed; the court has no drawn dimension.
   * @returns The court.
   */
  export function create(
    params: AutoMovieArchetypeSquashCourt.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<AutoMovieArchetypeSquashCourt.Affordance, never> {
    return createSquashCourtArchetype(params, seed);
  }

  /* Companion types and constants of {@link AutoMovieArchetypeSquashCourt.create}. */
  /**
   * `front` and `back`, the walls' centres; `tin`, the tin's top centre; `t`,
   * the short line's centre on the floor.
   */
  export type Affordance = "front" | "back" | "tin" | "t";

  /** Only the model's scene id; no dimension can be overridden. */
  export interface IParams {
    /** The model's id, unique in a scene; `squashCourt` when absent. */
    id?: string;
  }

  /** The floor's length, metres: WSF singles court, 9750 mm. */
  export const LENGTH: number = 9.75;

  /** The floor's width, metres: WSF singles court, 6400 mm. */
  export const WIDTH: number = 6.4;

  /** The front wall's out line, metres: WSF, 4570 mm. */
  export const FRONT: number = 4.57;

  /** The back wall's out line, metres: WSF, 2130 mm. */
  export const BACK: number = 2.13;

  /** The tin's top, metres: WSF, 480 mm. */
  export const TIN: number = 0.48;

  /** The short line's distance from the front wall, metres: WSF, 5440 mm. */
  export const SHORT: number = 5.44;
}

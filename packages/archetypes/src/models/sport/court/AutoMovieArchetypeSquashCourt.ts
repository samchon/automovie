import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { SQUASH_COURT_BACK } from "../../../internal/sport-implements/SQUASH_COURT_BACK";
import { SQUASH_COURT_FRONT } from "../../../internal/sport-implements/SQUASH_COURT_FRONT";
import { SQUASH_COURT_LENGTH } from "../../../internal/sport-implements/SQUASH_COURT_LENGTH";
import { SQUASH_COURT_SHORT } from "../../../internal/sport-implements/SQUASH_COURT_SHORT";
import { SQUASH_COURT_TIN } from "../../../internal/sport-implements/SQUASH_COURT_TIN";
import { SQUASH_COURT_WIDTH } from "../../../internal/sport-implements/SQUASH_COURT_WIDTH";
import { createSquashCourtArchetype } from "../../../internal/sport-implements/createSquashCourtArchetype";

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
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeSquashCourt.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSquashCourt.Affordance,
    never
  > {
    return createSquashCourtArchetype(params, seed);
  }

  /* Companion types and constants of {@link AutoMovieArchetypeSquashCourt.create}. */
  /**
   * `front` and `back`, the walls' centres; `tin`, the tin's top centre; `t`,
   * the short line's centre on the floor.
   */
  export type Affordance = "front" | "back" | "tin" | "t";

  /** The author states the mass; the rules fix every dimension. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;

    /** The court's whole mass, kilograms. */
    mass: number;

    /** The model's id, unique in a scene; `squashCourt` when absent. */
    id?: string;
  }

  /** The floor's length, metres: WSF singles court, 9750 mm. */
  export const LENGTH: number = SQUASH_COURT_LENGTH;

  /** The floor's width, metres: WSF singles court, 6400 mm. */
  export const WIDTH: number = SQUASH_COURT_WIDTH;

  /** The front wall's out line, metres: WSF, 4570 mm. */
  export const FRONT: number = SQUASH_COURT_FRONT;

  /** The back wall's out line, metres: WSF, 2130 mm. */
  export const BACK: number = SQUASH_COURT_BACK;

  /** The tin's top, metres: WSF, 480 mm. */
  export const TIN: number = SQUASH_COURT_TIN;

  /** The short line's distance from the front wall, metres: WSF, 5440 mm. */
  export const SHORT: number = SQUASH_COURT_SHORT;
}

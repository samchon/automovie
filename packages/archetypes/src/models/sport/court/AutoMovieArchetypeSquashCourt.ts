import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SQUASH_COURT_BACK } from "../../../internal/sport-implements/SQUASH_COURT_BACK";
import { SQUASH_COURT_FRONT } from "../../../internal/sport-implements/SQUASH_COURT_FRONT";
import { SQUASH_COURT_LENGTH } from "../../../internal/sport-implements/SQUASH_COURT_LENGTH";
import { SQUASH_COURT_REFERENCE } from "../../../internal/sport-implements/SQUASH_COURT_REFERENCE";
import { SQUASH_COURT_SHORT } from "../../../internal/sport-implements/SQUASH_COURT_SHORT";
import { SQUASH_COURT_TIN } from "../../../internal/sport-implements/SQUASH_COURT_TIN";
import { SQUASH_COURT_UNITS } from "../../../internal/sport-implements/SQUASH_COURT_UNITS";
import { SQUASH_COURT_WIDTH } from "../../../internal/sport-implements/SQUASH_COURT_WIDTH";
import { createSquashCourtArchetype } from "../../../internal/sport-implements/createSquashCourtArchetype";

/** Constructs the squash court archetype from its recipe. */
export namespace AutoMovieArchetypeSquashCourt {
  /**
   * A squash court, the World Squash Federation's singles court unless the
   * author states other sizes: the floor 9.75 m long along Z and 6.4 m wide
   * along X, the front wall at +Z standing to its 4.57 m out line, the side
   * walls falling from it to the back wall's 2.13 m out line, and the tin's top
   * 48 cm above the floor across the front wall. The model's origin is the
   * floor's centre, and the scene's ground is the floor.
   *
   * A ball is out above a wall's out line, so the walls stand to their lines:
   * what they return is in play. `front`, `back` and `tin` are the walls' and
   * the tin's centres on their faces, `t` the floor's short-line centre a rally
   * returns to. Left is `+X`, the left of a player who faces the front wall.
   *
   * @param params The mass and any size the author states.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeSquashCourt.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSquashCourt.Affordance,
    AutoMovieArchetypeSquashCourt.Dimension
  > {
    return createSquashCourtArchetype(params, seed);
  }

  /* Companion types and constants of {@link AutoMovieArchetypeSquashCourt.create}. */
  /**
   * `front` and `back`, the walls' centres; `tin`, the tin's top centre; `t`,
   * the short line's centre on the floor.
   */
  export type Affordance = "front" | "back" | "tin" | "t";

  /**
   * The sizes that are the reference's unless the author states them, metres:
   *
   * - `length`, `width`: the floor between the walls' inner faces.
   * - `front`, `back`: how high the front and the back wall stand.
   * - `tin`, `tinDepth`: the tin's height and how far it stands off the wall.
   * - `short`: the short line's distance from the front wall.
   * - `thickness`: the walls'.
   */
  export type Shape =
    | "length"
    | "width"
    | "front"
    | "back"
    | "tin"
    | "tinDepth"
    | "short"
    | "thickness";

  /** The dimensions: a {@link Shape} and `mass`, the court's in kilograms. */
  export type Dimension = Shape | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SQUASH_COURT_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE: Readonly<Record<Shape, number>> =
    SQUASH_COURT_REFERENCE;

  /** The author states the mass, and any size other than the rule's. */
  export interface IParams extends Partial<Record<Shape, number>> {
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

import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { FOOTBALL_FLAG_LENGTH } from "../../../internal/sport-implements/FOOTBALL_FLAG_LENGTH";
import { FOOTBALL_FLAG_THICKNESS } from "../../../internal/sport-implements/FOOTBALL_FLAG_THICKNESS";
import { FOOTBALL_FLAG_WIDTH } from "../../../internal/sport-implements/FOOTBALL_FLAG_WIDTH";
import { createFootballFlagArchetype } from "../../../internal/sport-implements/createFootballFlagArchetype";

/** Constructs the football flag archetype from its recipe. */
export namespace AutoMovieArchetypeFootballFlag {
  /**
   * One flag of a flag football belt at the IFAF Flag Football Rules'
   * dimensions: a strip 15 to 16 inches long from its socket (the middle, 15.5
   * in), 1.8 to 2.0 inches wide (1.9 in) and 0.02 to 0.10 inches thick (0.06
   * in), hanging down along -Y from its socket at the origin. A player wears
   * one at each hip; a defender's hand that grips it pulls it off.
   *
   * `socket` is where it clips to the belt, worn on the hips; `tip` its free
   * end, `grip` the middle a pulling hand closes on.
   *
   * @param params The model's id.
   * @param seed Supply a seed for any unfixed choices or measurements.The seed; the flag has no drawn dimension.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeFootballFlag.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFootballFlag.Affordance,
    never
  > {
    return createFootballFlagArchetype(params, seed);
  }

  /* Companion types and constants of {@link AutoMovieArchetypeFootballFlag.create}. */
  /**
   * `socket`, where it clips to the belt; `grip`, its middle; `tip`, its free
   * end.
   */
  export type Affordance = "socket" | "grip" | "tip";

  /** Only the model's scene id; no dimension can be overridden. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    mass: number;
    /** The model's id, unique in a scene; `footballFlag` when absent. */
    id?: string;
  }

  /** The flag's length from its socket, metres: IFAF, 15 to 16 in. */
  export const LENGTH: number = FOOTBALL_FLAG_LENGTH;

  /** The flag's width, metres: IFAF, 1.8 to 2.0 in. */
  export const WIDTH: number = FOOTBALL_FLAG_WIDTH;

  /** The flag's thickness, metres: IFAF, 0.02 to 0.10 in. */
  export const THICKNESS: number = FOOTBALL_FLAG_THICKNESS;
}

import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { FOOTBALL_FLAG_BANDS } from "../../../internal/sport-implements/FOOTBALL_FLAG_BANDS";
import { FOOTBALL_FLAG_LENGTH } from "../../../internal/sport-implements/FOOTBALL_FLAG_LENGTH";
import { FOOTBALL_FLAG_THICKNESS } from "../../../internal/sport-implements/FOOTBALL_FLAG_THICKNESS";
import { FOOTBALL_FLAG_WIDTH } from "../../../internal/sport-implements/FOOTBALL_FLAG_WIDTH";
import { createFootballFlagArchetype } from "../../../internal/sport-implements/createFootballFlagArchetype";

/** One flag of flag football, the strip that hangs from a player's belt. */
export namespace AutoMovieArchetypeFootballFlag {
  /**
   * One flag of a flag football belt at the IFAF Flag Football Rules'
   * dimensions: a strip 15 to 16 inches long from its socket (the middle, 15.5
   * in), 1.8 to 2.0 inches wide (1.9 in) and 0.02 to 0.10 inches thick (0.06
   * in), hanging down along -Y from its socket at the origin. It is limp: hinges
   * across it let it swing and fold as the wearer runs. A player wears one at each
   * hip on a belt of its own model; the belt lets go of `mount` when a
   * defender's hand pulls the flag.
   *
   * `mount` is where it clips to the belt, worn on the hips; `tip` its free
   * end, `grip` the middle a pulling hand closes on.
   *
   * @param params The mass and any size or stiffness the author states.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeFootballFlag.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFootballFlag.Affordance,
    AutoMovieArchetypeFootballFlag.Dimension
  > {
    return createFootballFlagArchetype(params, seed);
  }

  /* Companion types and constants of {@link AutoMovieArchetypeFootballFlag.create}. */
  /**
   * `mount`, where it clips to the belt; `grip`, its middle; `tip`, its free
   * end; `fold1` and on, the hinges across it from the top.
   */
  export type Affordance = "mount" | "grip" | "tip" | `fold${number}`;

  /** The strip's sizes, metres. */
  export type Size = "length" | "width" | "thickness";

  /**
   * The dimensions: a {@link Size}; `fold`, how far the strip turns at a hinge
   * either way, degrees; and `mass`, kilograms.
   */
  export type Dimension = Size | "fold" | "mass";

  /** What the rules allow of each size, which binds no stated one. */
  export const BANDS: Readonly<Record<Size, IAutoMovieModelBand>> =
    FOOTBALL_FLAG_BANDS;

  /**
   * The author states the mass. A size left out is the middle of the rules'
   * range.
   */
  export interface IParams extends Partial<Record<Size, number>> {
    location?: IAutoMovieCompilerLocation;

    /** How far the strip turns at a hinge either way, degrees; 80 when absent. */
    fold?: number;

    /**
     * How many equal lengths the strip hangs in, with a hinge between each two; 5
     * when absent.
     *
     * @type uint32
     * @minimum 1
     */
    lengths?: number;

    /** The flag's mass, kilograms. */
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

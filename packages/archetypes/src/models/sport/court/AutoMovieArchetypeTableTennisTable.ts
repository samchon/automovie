import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { TABLE_TENNIS_TABLE_HEIGHT } from "../../../internal/racquet-geometry/TABLE_TENNIS_TABLE_HEIGHT";
import { TABLE_TENNIS_TABLE_LENGTH } from "../../../internal/racquet-geometry/TABLE_TENNIS_TABLE_LENGTH";
import { TABLE_TENNIS_TABLE_NET } from "../../../internal/racquet-geometry/TABLE_TENNIS_TABLE_NET";
import { TABLE_TENNIS_TABLE_WIDTH } from "../../../internal/racquet-geometry/TABLE_TENNIS_TABLE_WIDTH";
import { createTableTennisTableArchetype } from "../../../internal/racquet-geometry/createTableTennisTableArchetype";

/** Constructs the table tennis table archetype from its recipe. */
export namespace AutoMovieArchetypeTableTennisTable {
  /**
   * A table tennis table at the ITTF Laws' dimensions: the playing surface 2.74
   * m long along Z and 1.525 m wide along X, lying 76 cm above the floor (Law
   * 2.1.1), with a net 15.25 cm high across its middle whose posts stand 15.25
   * cm outside the side lines (Law 2.2.2), on four legs. The model's origin is
   * the floor under the net's centre.
   *
   * `surface` is the playing surface's centre, `net` the top of the net's
   * centre, and `end` and `far` the middles of the two end lines, where a
   * server stands behind and a receiver faces.
   *
   * @param params The model's id.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeTableTennisTable.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTableTennisTable.Affordance,
    "mass"
  > {
    return createTableTennisTableArchetype(params, seed);
  }

  /* Companion types and constants of {@link AutoMovieArchetypeTableTennisTable.create}. */
  /**
   * `surface`, the playing surface's centre; `net`, the net's top centre; `end`
   * and `far`, the middles of the two end lines.
   */
  export type Affordance = "surface" | "net" | "end" | "far";

  /** The author states the mass; the laws fix every dimension. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;

    /** The table's whole mass, kilograms. */
    mass: number;

    /** The model's id, unique in a scene; `tableTennisTable` when absent. */
    id?: string;
  }

  /** The playing surface's length, metres: ITTF Law 2.1.1, 2.74 m. */
  export const LENGTH: number = TABLE_TENNIS_TABLE_LENGTH;

  /** The playing surface's width, metres: ITTF Law 2.1.1, 1.525 m. */
  export const WIDTH: number = TABLE_TENNIS_TABLE_WIDTH;

  /**
   * The playing surface's height above the floor, metres: ITTF Law 2.1.1, 76
   * cm.
   */
  export const HEIGHT: number = TABLE_TENNIS_TABLE_HEIGHT;

  /**
   * The net's height above the playing surface, and its posts' reach outside
   * the side lines, metres: ITTF Law 2.2.2, 15.25 cm.
   */
  export const NET: number = TABLE_TENNIS_TABLE_NET;
}

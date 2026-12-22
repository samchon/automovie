import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { CUE_TABLE_BANDS } from "../../../internal/sport-implements/CUE_TABLE_BANDS";
import { CUE_TABLE_UNITS } from "../../../internal/sport-implements/CUE_TABLE_UNITS";
import { createCueTableArchetype } from "../../../internal/sport-implements/createCueTableArchetype";

/** A 9 ft pool table with six open pockets. */
export namespace AutoMovieArchetypeCueTable {
  /**
   * Declares a pool table standing on the floor at the origin, its length along
   * `Z`.
   *
   * Each pocket is an open recess down to the cabinet, without a shelf, a liner
   * or a ball return.
   *
   * @param params The table's mass, and any dimension to fix.
   * @param seed Draws the dimensions left out.
   */
  export function create(
    params: AutoMovieArchetypeCueTable.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCueTable.Affordance,
    AutoMovieArchetypeCueTable.Dimension
  > {
    return createCueTableArchetype(params, seed);
  }
  /**
   * The affordance ids:
   *
   * - `bed`: the playing surface at `height` above the floor, an unrotated frame
   *   at its centre with `+Y` up; it is `width` along `X` and `length` along
   *   `Z`.
   * - `headRail`, `footRail`, `leftRail`, `rightRail`: the cushions' nose lines
   *   on `-Z`, `+Z`, `+X` and `-X`, at the nose's height above the bed. Each is
   *   a ledge with `+Y` up, `+X` along the cushion and `+Z` out from the bed,
   *   where a hand bridges or a player leans. The head and foot sites run the
   *   cushion between the corner pockets; the side sites run only the section
   *   between the head's corner pocket and the side pocket.
   * - `headLeftPocket`, `headRightPocket`: the corner pockets' mouth centres at
   *   the head end on `+X` and `-X`.
   * - `leftPocket`, `rightPocket`: the side pockets' mouth centres at the long
   *   cushions' middles on `+X` and `-X`.
   * - `footLeftPocket`, `footRightPocket`: the corner pockets' mouth centres at
   *   the foot end on `+X` and `-X`.
   *
   * Every pocket is an unrotated socket frame at the bed's height, the target a
   * shot sends a ball to.
   */
  export type Affordance =
    | "bed"
    | "headRail"
    | "footRail"
    | "leftRail"
    | "rightRail"
    | "headLeftPocket"
    | "headRightPocket"
    | "leftPocket"
    | "rightPocket"
    | "footLeftPocket"
    | "footRightPocket";

  /**
   * The table dimensions in metres unless stated.
   *
   * - `width`, `length`: the playing surface.
   * - `height`: the bed above the floor.
   * - `nose`: the cushion's nose above the bed, as a share of the ball's
   *   diameter.
   * - `ballDiameter`: the regulation ball diameter.
   * - `rail`: a rail's width with its cushion.
   * - `mouth`, `cut`: a corner pocket's mouth, and how much of each cushion it
   *   takes. The author states neither.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "width"
    | "length"
    | "height"
    | "nose"
    | "ballDiameter"
    | "rail"
    | "mouth"
    | "cut"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = CUE_TABLE_UNITS;

  /** The whole table's mass, and any drawn dimension to fix. */
  export interface IParams
    extends Partial<Record<Exclude<Dimension, "mouth" | "cut">, number>> {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

    /** Mass of the whole table, kilograms. */
    mass: number;

    /** The model's id, unique in a scene; `cueTable` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    CUE_TABLE_BANDS;
}

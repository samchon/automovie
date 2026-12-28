import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareTableTennisTablePart } from "../../../internal/sport-parts/declareTableTennisTablePart";
import { RACQUET_DRESSES } from "../../../internal/racquet-geometry/RACQUET_DRESSES";
import{ TABLE_TENNIS_TABLE_REFERENCE } from "../../../internal/racquet-geometry/TABLE_TENNIS_TABLE_REFERENCE";
import { TABLE_TENNIS_TABLE_UNITS } from "../../../internal/racquet-geometry/TABLE_TENNIS_TABLE_UNITS";
import { createTableTennisTableArchetype } from "../../../internal/racquet-geometry/createTableTennisTableArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A table tennis or ping-pong table with its net. */
export namespace AutoMovieArchetypeTableTennisTable {
  /**
   * A table tennis table, the ITTF Laws' unless the author states other sizes:
   * the playing surface 2.74 m long along Z and 1.525 m wide along X, lying 76
   * cm above the floor (Law 2.1.1), with a net 15.25 cm high across its middle
   * whose posts reach 15.25 cm outside the side lines (Law 2.2.2), on four
   * legs. Each post stands on an arm clamped under the top's edge. The model's
   * origin is the floor under the net's centre.
   *
   * `top` is the playing surface's centre, `net` the top of the net's
   * centre, and `end` and `far` the middles of the two end lines, where a
   * server stands behind and a receiver faces.
   *
   * Use `detail: "high"` for the broken edges of the top, legs of rolled tube and the net's clamps.
   *
   * @param params The mass and any size the author states.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeTableTennisTable.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTableTennisTable.Affordance,
    AutoMovieArchetypeTableTennisTable.Dimension
  > {
    const { detail, ...table } = params;
    return dressModel(
      createTableTennisTableArchetype(table, seed),
      detail,
      RACQUET_DRESSES.tableTennisTable,
    );
  }

  /* Companion types and constants of {@link AutoMovieArchetypeTableTennisTable.create}. */
  /**
   * `top`, the playing surface's centre; `net`, the net's top centre; `end`
   * and `far`, the middles of the two end lines.
   */
  export type Affordance = "top" | "net" | "end" | "far";

  /**
   * The sizes that are the reference's unless the author states them, metres:
   *
   * - `length`, `width`, `height`: the playing surface and its height above the
   *   floor.
   * - `net`: the net's height above the playing surface.
   * - `overhang`: how far the net's posts reach outside a side line.
   * - `netThickness`: the net's band's.
   * - `netBand`: how much of the net's height the band along its top takes.
   * - `netMesh`, `twine`: a square of the net from string to string, and how thick
   *   a string is.
   * - `netDensity`: how much the net weighs beside the top's wood, a ratio.
   * - `post`: a post's radius.
   * - `clamp`, `clampWidth`, `clampThickness`: how far a post's arm runs in under
   *   the top, and the arm's section.
   * - `top`: the top's thickness.
   * - `leg`, `inset`: a leg's side and its middle's distance from the top's edges.
   */
  export type Shape =
    | "length"
    | "width"
    | "height"
    | "net"
    | "overhang"
    | "netThickness"
    | "netBand"
    | "netMesh"
    | "twine"
    | "netDensity"
    | "post"
    | "clamp"
    | "clampWidth"
    | "clampThickness"
    | "top"
    | "leg"
    | "inset";

  /** The dimensions: a {@link Shape} and `mass`, the table's in kilograms. */
  export type Dimension = Shape | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TABLE_TENNIS_TABLE_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE = {
    ...TABLE_TENNIS_TABLE_REFERENCE,
    mass: 130,
  } as const;

  /** The author states the mass, and any size other than the laws'. */
  export interface IParams
    extends Partial<Record<Shape, number>>, AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<
      "top" | "net" | "band" | "stand",
      string
    >>>;

    /** The table's whole mass, kilograms. */
    mass: number;

    /** The model's id, unique in a scene; `tableTennisTable` when absent. */
    id?: string;
  }

  /** A table tennis table as one part, metres and kilograms. */
  export interface IPartParams extends Readonly<Partial<Record<Shape, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<"top" | "net" | "band" | "stand", string>>>;
  }

  /**
   * Declare a regulation table tennis table as one part standing on four legs over the origin.
   *
   * Exposes `top`, `net`, `end` and `far`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTableTennisTablePart(params);
  }
}

import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareCueTablePart } from "../../../internal/sport-parts/declareCueTablePart";
import { CUE_TABLE_BANDS } from "../../../internal/sport-implements/CUE_TABLE_BANDS";
import { CUE_TABLE_REFERENCE } from "../../../internal/sport-implements/CUE_TABLE_REFERENCE";
import { CUE_TABLE_UNITS } from "../../../internal/sport-implements/CUE_TABLE_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createCueTableArchetype } from "../../../internal/sport-implements/createCueTableArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A 9 ft pool table with six pockets. */
export namespace AutoMovieArchetypeCueTable {
  /**
   * Declares a pool table standing on the floor at the origin, its length along
   * `Z`.
   *
   * Each pocket is a hole in the cabinet with a leather bag hung in it, where a
   * ball that falls stays. The bed overhangs the hole as far as the mouth
   * leaves. There is no ball return.
   *
   * Use `detail: "high"` for cushions with their nose over the bed and pockets with a rolled rim.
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
    const { detail, ...table } = params;
    return dressModel(
      createCueTableArchetype(table, seed),
      detail,
      SPORT_DRESSES.cueTable,
    );
  }
  /**
   * The affordance ids:
   *
   * - `top`: the playing surface at `height` above the floor, an unrotated frame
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
    | "top"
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
   * - `mouth`, `sideMouth`: a pocket's mouth from cushion to cushion, at a corner
   *   and at the middle of a long side.
   * - `cut`: how much of each cushion a corner's mouth takes, which follows from
   *   it. The author does not state it.
   * - a {@link Shape}.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | Shape
    | "width"
    | "length"
    | "height"
    | "nose"
    | "ballDiameter"
    | "rail"
    | "mouth"
    | "sideMouth"
    | "cut"
    | "mass";

  /**
   * The sizes that are the reference's unless the author states them, metres:
   *
   * - `bedDepth`: how deep the bed lies between its rails' feet and its cloth.
   * - `pocket`: the radius of a pocket's hole under the bed.
   * - `bagWall`, `bagDepth`: how thick a bag's leather is, and how deep it hangs
   *   below the bed's underside.
   */
  export type Shape = "bedDepth" | "pocket" | "bagWall" | "bagDepth";

  /** What a size without a rule is where the author states none. */
  export const REFERENCE = {
    ...CUE_TABLE_REFERENCE,
    mass: 300,
  } as const;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = CUE_TABLE_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `cloth`: the bed.
   * - `rails`: the cushions' rails and the legs.
   * - `cabinet`: the box under the bed.
   * - `bags`: the pockets.
   */
  export type Colored = "cabinet" | "bags" | "cloth" | "rails";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.cueTable;

  /** The whole table's mass, and any drawn dimension to fix. */
  export interface IParams
    extends
      Partial<Record<Exclude<Dimension, "cut">, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Mass of the whole table, kilograms. */
    mass: number;

    /** The model's id, unique in a scene; `cueTable` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<Partial<Record<
    Dimension, IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>
  >>> = CUE_TABLE_BANDS;

  /** A 9 ft pool table as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "cut" | "mass">, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a six-pocket pool table as one part standing on the floor along `Z`.
   *
   * Exposes `top`, four cushion rails and six pocket mouth targets.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCueTablePart(params);
  }
}

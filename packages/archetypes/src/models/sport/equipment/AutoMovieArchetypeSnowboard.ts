import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { SNOWBOARD_REFERENCE } from "../../../internal/sport-implements/SNOWBOARD_REFERENCE";
import { SNOWBOARD_UNITS } from "../../../internal/sport-implements/SNOWBOARD_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createSnowboardArchetype } from "../../../internal/sport-implements/createSnowboardArchetype";
import { declareSnowboardPart } from "../../../internal/sport-parts/declareSnowboardPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A snowboard with its bindings: a waisted deck, two pads, highbacks and straps. */
export namespace AutoMovieArchetypeSnowboard {
  /**
   * A snowboard lying on the snow, its nose toward `-Z`.
   *
   * The deck narrows in a curve to its waist and turns up at both ends. Each
   * foot has a pad across the board, a highback behind the heel and a strap over
   * the instep that swings open about the pad's rear edge. A board
   * with a stated `flex` bends up at its ends by the channel `flex`, metres, and
   * down where that is negative. Length, waist and stance are a Burton Custom Camber
   * 154's and the bindings the reference's, unless the author states them.
   *
   * Use `detail: "high"` for ribbed footbeds and rounded highbacks.
   *
   * @param params The end widths, thickness, rise and mass, and any size the
   *   author states.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeSnowboard.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSnowboard.Affordance,
    AutoMovieArchetypeSnowboard.Dimension
  > {
    const { detail, ...board } = params;
    return dressModel(
      createSnowboardArchetype(board, seed),
      detail,
      SPORT_DRESSES.snowboard,
    );
  }

  /**
   * The affordance ids. Left and right are those of a board that slides nose
   * first, so its left is `-X`. Each site is an unrotated frame with `+Y` up:
   *
   * - `top`: the board's top at its waist, the centre, the waist's width along
   *   `X` and as long along `Z` as the board lies on the snow.
   * - `frontBinding`, `rearBinding`: the tops of the binding pads, `stance` apart
   *   about the centre, the front one toward the nose on `-Z`, where the
   *   rider's feet stand across the board. Each is the waist's width along `X`
   *   and `padDepth` along `Z`.
   * - `leftEdge`, `rightEdge`: the base's side edges at the waist on `-X` and
   *   `+X`, socket points at snow level, the edges a turning rider sets the
   *   board on.
   *
   * `flexBend<k>` are the hinges of a deck with a `flex`, from the nose. `frontStrap` and
   * `rearStrap` are the straps' joints, degrees from closed. A closed
   * strap stays shut until the channel `frontBuckle` or `rearBuckle` of the staging is
   * above 0.
   */
  export type Affordance =
    | "top"
    | "frontBinding"
    | "rearBinding"
    | "leftEdge"
    | "rightEdge"
    | "frontStrap"
    | "rearStrap"
    | `flexBend${number}`;

  /**
   * The sizes that are the reference's unless the author states them, metres:
   *
   * - `length`, `waist`: the board's length and its width at the middle.
   * - `stance`: the distance between the middles of the two bindings.
   * - `endLength`: how long each turned-up end is.
   * - `padHeight`, `padDepth`: a binding pad's height and its size along the
   *   board, which is the width of a boot with its strap.
   * - `instep`: how high the strap arches over the pad.
   * - `strapWidth`, `strapThickness`: the strap's own.
   * - `backHeight`, `backThickness`: the highback's.
   * - `opening`: how far a strap swings open, degrees.
   */
  export type Shape =
    | "length"
    | "waist"
    | "stance"
    | "endLength"
    | "padHeight"
    | "padDepth"
    | "instep"
    | "strapWidth"
    | "strapThickness"
    | "backHeight"
    | "backThickness"
    | "opening";

  /**
   * The dimensions: a {@link Shape} and
   *
   * - `hip`: the board's width where it meets the snow before and behind, metres.
   * - `tip`: its width at the ends, metres.
   * - `thickness`: the deck's, metres.
   * - `rise`: how high the ends turn up, metres.
   * - `mass`: the whole board with its bindings, kilograms.
   * - `flex`: how far an end goes up at the most with the middle held, metres; a
   *   board without it is stiff.
   */
  export type Dimension =
    | Shape
    | "hip"
    | "tip"
    | "thickness"
    | "rise"
    | "mass"
    | "flex";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SNOWBOARD_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE = {
    ...SNOWBOARD_REFERENCE,
    mass: 3,
    hip: 0.29,
    tip: 0.17,
    thickness: 0.012,
    rise: 0.046,
  } as const;

  /**
   * The parts that have a color of their own:
   *
   * - `deck`: the board.
   * - `pads`: what the feet stand on.
   * - `straps`: the straps and the highbacks.
   */
  export type Colored = "deck" | "pads" | "straps";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.snowboard;

  /** The author states the mass and the outline's sizes, in metres. */
  export interface IParams
    extends Partial<Record<Shape, number>>, AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** The board's whole mass with its bindings, kilograms. */
    mass: number;
    hip: number;
    tip: number;
    thickness: number;
    rise: number;
    flex?: number;

    /**
     * Whether the rider leads with the right foot and faces the board's left, so
     * that the highbacks stand on its right; `false` when absent.
     */
    goofy?: boolean;

    /** Scene id, unique if a scene has multiple snowboards. */
    id?: string;
  }

  /** A snowboard as one part, metres, degrees and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Shape | "hip" | "tip" | "thickness" | "rise", PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly goofy?: boolean;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a snowboard as one part lying along `Z` with its nose toward `-Z`.
   *
   * Exposes `top`, `frontBinding`, `rearBinding`, `leftEdge`, `rightEdge`, `frontStrap`,
   * `rearStrap`, `frontBuckle` and `rearBuckle`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSnowboardPart(params);
  }
}

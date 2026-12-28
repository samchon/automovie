import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declarePlyoBoxPart } from "../../internal/gym-parts/declarePlyoBoxPart";
import { PLYO_BOX_UNITS } from "../../internal/training-apparatus/PLYO_BOX_UNITS";
import { TRAINING_COLORS } from "../../internal/training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../../internal/training-apparatus/TRAINING_DRESSES";
import { createPlyoBoxArchetype } from "../../internal/training-apparatus/createPlyoBoxArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A plyo box to jump or step onto. */
export namespace AutoMovieArchetypePlyoBox {
  /**
   * A plyometric box: a closed wooden box stepped or jumped onto.
   *
   * It stands on the floor with the middle of its footprint at the origin, four
   * boards round a lid and a bottom. `top` is its upper face.
   *
   * Use `detail: "high"` for boards with broken edges.
   *
   * @param params The box's three sizes, its boards and its mass.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypePlyoBox.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePlyoBox.Affordance,
    AutoMovieArchetypePlyoBox.Dimension
  > {
    const { detail, ...box } = params;
    return dressModel(
      createPlyoBoxArchetype(box, seed),
      detail,
      TRAINING_DRESSES.plyoBox,
    );
  }

  /** The affordance ids: `top`, the top. */
  export type Affordance = "top";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the top above the floor.
   * - `width`: along `X`.
   * - `depth`: along `Z`.
   * - `mass`: kilograms.
   * - `board`: how thick its boards are.
   */
  export type Dimension = "height" | "width" | "depth" | "mass" | "board";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = PLYO_BOX_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `box`: all of it.
   */
  export type Colored = "box";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TRAINING_COLORS.plyoBox;

  /** Where the box is declared, its sizes and its mass. */
  export interface IParams
    extends
      Record<Exclude<Dimension, "board">, number>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** Thickness of the boards, metres; 3/4 inch when absent. */
    board?: number;

    /** The model's id, unique in a scene; `plyoBox` when absent. */
    id?: string;
  }

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    height: 0.6,
    width: 0.7,
    depth: 0.55,
    mass: 19,
  } as const;

  /** A box that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends
      Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The whole box, kilograms. */
    readonly massKg?: PartMeasure;

    /** Matter of the boards; `wood` when absent. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a plyo box as one part that stands on the floor at `base`, its upper face at the
   * site `top`.
   *
   * @param params The sizes and the weight; those of {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePlyoBoxPart(params);
  }
}

import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { PELL_COLORS } from "../../internal/stage-prop-geometry/PELL_COLORS";
import { PELL_DRESS } from "../../internal/stage-prop-geometry/PELL_DRESS";
import { PELL_REFERENCE } from "../../internal/stage-prop-geometry/PELL_REFERENCE";
import { PELL_UNITS } from "../../internal/stage-prop-geometry/PELL_UNITS";
import { createPellArchetype } from "../../internal/stage-prop-geometry/createPellArchetype";
import { declarePellPart } from "../../internal/striking-parts/declarePellPart";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares the upright post that a swordsman strikes in drill. */
export namespace AutoMovieArchetypePell {
  /**
   * A pell: the upright post a swordsman strikes in solo drill.
   *
   * The post stands on the ground at the origin, on four braced feet or let into
   * the ground, where `buried` of it lies below height zero. `target` is its `+Z` side, the
   * face a drill's cuts and thrusts are aimed at, as wide as the post and as
   * high; a site on it names a height, so a cut to the head and a cut to the
   * leg are two sites of one contact. `top` is the post's upper end.
   *
   * @param params Source location, authored dimensions and optional id.
   * @param seed Optional compiler seed.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypePell.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePell.Affordance,
    AutoMovieArchetypePell.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(createPellArchetype(own, seed), detail, PELL_DRESS);
  }

  /**
   * The affordance ids:
   *
   * - `target`: the post's `+Z` side, facing the striker; its width is the post's
   *   thickness and its depth the post's height.
   * - `top`: the upper end, facing up.
   */
  export type Affordance = "target" | "top";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the post above the ground.
   * - `diameter`: the post's thickness.
   * - `mass`: of everything together, kilograms.
   * - `footSpan`, `footWidth`, `footHeight`: of a stand, across two opposite
   *   feet, and one foot's section.
   * - `braceHeight`, `braceWidth`: where the braces meet the post, and their
   *   square section.
   * - `buried`: of a post let into the ground, its length below it.
   */
  export type Dimension =
    | "height"
    | "diameter"
    | "mass"
    | "footSpan"
    | "footWidth"
    | "footHeight"
    | "braceHeight"
    | "braceWidth"
    | "buried";

  /**
   * What holds the post: a `stand` of four braced feet, or the `ground` it is
   * let into.
   */
  export type Footing = "stand" | "ground";

  /** What a size of either footing is where the author states none. */
  export const REFERENCE = {
    ...PELL_REFERENCE,
    height: 1.83,
    diameter: 0.2,
    mass: 43,
  } as const;

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PELL_UNITS;

  /** Source location, author-supplied dimensions and optional id. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** What holds the post, a stand when absent. */
    footing?: Footing;

    /** The model's id, unique in a scene; `pell` when absent. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What has a colour of its own. */
  export type Colored = "wood";

  /** The authored colours of a pell whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = PELL_COLORS;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The sizes of the post that differ from {@link REFERENCE}, metres, and the mass. */
  export interface IPostPartParams
    extends Readonly<Partial<Record<"height" | "diameter", PartMeasure>>> {
    /**
     * Mass of everything together, kilograms. Absent, the pell of {@link REFERENCE} has its
     * mass and any other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /** A pell on four braced feet. */
  export interface IStandPartParams
    extends
      IPostPartParams,
      Readonly<
        Partial<
          Record<
            "footSpan" | "footWidth" | "footHeight" | "braceHeight" | "braceWidth",
            PartMeasure
          >
        >
      > {
    readonly footing?: "stand";
  }

  /** A pell let into the ground. */
  export interface IGroundPartParams
    extends IPostPartParams, Readonly<Partial<Record<"buried", PartMeasure>>> {
    readonly footing: "ground";
  }

  /** What holds the post and what differs from the reference; a stand when absent. */
  export type IPartParams = IStandPartParams | IGroundPartParams;

  /**
   * Declare a pell on the ground at the origin with every place of {@link Affordance}.
   *
   * @param params What differs from the reference.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePellPart(params, REFERENCE);
  }
}

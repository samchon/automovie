import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IScenicContainerInputs } from "../../../internal/container-geometry/IScenicContainerInputs";
import { PLANK_COFFER_BUILD } from "../../../internal/container-geometry/PLANK_COFFER_BUILD";
import { PLANK_COFFER_COLORS } from "../../../internal/container-geometry/PLANK_COFFER_COLORS";
import { createPlankCofferArchetype } from "../../../internal/container-geometry/createPlankCofferArchetype";
import { declarePlankCofferPart } from "../../../internal/container-parts/declarePlankCofferPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a hollow plank coffer with a hinged lid that things rest on. */
export namespace AutoMovieArchetypePlankCoffer {
  /**
   * Build a plank coffer with a projecting lid at the drawn overall height.
   *
   * The `top` footprint spans the whole lid across X and Z. The lid turns up
   * about its rear edge and opens the hollow, whose floor is `inside`.
   *
   * @param params The sizes and mass of the coffer, optional scene ID and
   *   build. The default ID is `scenicContainer`.
   * @param seed Explicit seed for any sourced ranges.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypePlankCoffer.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePlankCoffer.Affordance,
    AutoMovieArchetypePlankCoffer.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createPlankCofferArchetype(physical, seed),
      detail,
      FITTING_DETAILS.plankCoffer,
    );
  }

  /**
   * Width and depth of the projecting lid, complete Y height in metres, and
   * mass in kilograms.
   */
  export type Dimension = "depth" | "height" | "mass" | "width";

  /**
   * - `top`: the upward footprint over the full lid.
   * - `inside`: the bottom board between the walls and the corner posts.
   * - `lidGrip`: the front edge of the lid, which overhangs the chest.
   * - `lid`: the lid's hinge along the rear, which opens as it turns.
   */
  export type Affordance = "top" | "inside" | "lidGrip" | "lid";

  /** How a coffer is made; shares are of its outside sizes. */
  export interface IBuild {
    /** The lid's height as a share of the coffer's. */
    lid: number;

    /** Courses of planks from the ground to the lid. */
    courses: number;

    /** Width and depth of the chest under the lid as shares of the lid's. */
    bodyWidth: number;
    bodyDepth: number;

    /** Thickness of a board as a share of the shorter of width and depth. */
    board: number;

    /** Radius of a hinge's barrel as a share of the lid's rear overhang. */
    barrel: number;

    /** Length of a barrel, and between the two's middles, shares of the width. */
    barrelLength: number;
    barrelsApart: number;

    /**
     * How far the lid opens, degrees. With the default barrel its rear edge
     * meets the chest's back at 126 degrees.
     */
    opening: number;
  }

  /** The colors of a coffer, as `#rrggbb`. */
  export interface IColors {
    /** Those the courses take in turn from the ground up. The bottom has the first. */
    planks: readonly [string, ...string[]];

    /** That of the lid and the corner posts. */
    lid: string;

    hinges: string;
  }

  /** The build of a coffer whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = PLANK_COFFER_BUILD;

  /** The colors where the author states none. */
  export const COLORS: Readonly<IColors> = PLANK_COFFER_COLORS;

  /** Outside sizes and mass, all of them needed, optional scene ID and build. */
  export interface IParams extends IScenicContainerInputs, AutoMovieArchetypeDetail.IOptions {
    /** What the coffer is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}. */
    colors?: Readonly<Partial<IColors>>;
  }

  /**
   * Reference coffer specimen for callers without measured dimensions: 0.5 by
   * 0.4 by 0.3 m exterior and 1 kg mass. Pass all four dimensions explicitly to
   * `create`; they remain required inputs, not defaults.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    width: 0.5,
    height: 0.4,
    depth: 0.3,
    mass: 1,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, lid and mass of a coffer. Absent sizes are those of {@link REFERENCE}. */
  export interface IPartParams {
    /** Width of the lid along `X`, metres. */
    readonly width?: PartMeasure;

    /** Height with the lid, metres. */
    readonly height?: PartMeasure;

    /** Depth of the lid along `Z`, metres. */
    readonly depth?: PartMeasure;

    /** How far the lid opens, degrees; that of {@link BUILD} when absent. */
    readonly opening?: PartMeasure;

    /**
     * Another lid. Its port `base` comes to the middle of the hinge line, its axes as those of
     * the shut coffer, and it has the sites `grip` and `top`.
     */
    readonly lid?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass, kilograms. Absent, the default coffer has the mass of {@link REFERENCE} and any
     * other one weighs by its boards.
     */
    readonly kg?: number;
  }

  /**
   * Declare a plank coffer standing on the origin, its front toward `+Z`.
   *
   * The control `lid` raises the lid from shut at 0. It has `rest`, `inside` and `mouth`, and on
   * the lid `top` and `lidGrip`.
   *
   * @param params What differs from the reference coffer.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePlankCofferPart(params, REFERENCE);
  }
}

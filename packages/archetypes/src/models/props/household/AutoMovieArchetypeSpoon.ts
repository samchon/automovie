import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { CUTLERY_DRESSES } from "../../../internal/hand-tool-geometry/CUTLERY_DRESSES";
import { HAND_TOOL_DRAW_UNITS } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_UNITS";
import type { HandToolDrawDimension } from "../../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { IHandToolDrawParams } from "../../../internal/hand-tool-geometry/IHandToolDrawParams";
import { SPOON_COLORS } from "../../../internal/hand-tool-geometry/SPOON_COLORS";
import { createSpoonArchetype } from "../../../internal/hand-tool-geometry/createSpoonArchetype";
import { declareSpoonPart } from "../../../internal/household-parts/declareSpoonPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a steel spoon with a precision grip and outward bowl contact. */
export namespace AutoMovieArchetypeSpoon {
  /**
   * Build a steel spoon from a cylindrical handle and a hollow bowl, round
   * unless the author states its `bowlWidth`.
   *
   * The handle runs along `+Y` from its butt at the origin. The bowl's outer
   * rim marks the spoon's full length and its `face` points `+Z`.
   *
   * @param params Source location and measured inputs for this specimen.
   * @param seed Select omitted catalogue values where available.
   * @returns A model declaration with the working face and grip.
   */
  export function create(
    { detail, ...params }: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSpoon.Affordance,
    HandToolDrawDimension
  > {
    return dressModel(
      createSpoonArchetype(params, seed),
      detail,
      CUTLERY_DRESSES.steel,
    );
  }

  /** Precision `grip` facing `-Z` and `face` on the bowl's `+Z` side. */
  export type Affordance = "face" | "grip";

  /** The dimensions a spoon reads, metres and kilograms. */
  export type Dimension =
    | "bowl"
    | "bowlWidth"
    | "bowlDepth"
    | "sheet"
    | "gripDiameter"
    | "gripLength"
    | "length"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HAND_TOOL_DRAW_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `bowl`: the bowl.
   * - `handle`: the handle.
   */
  export type Colored = "bowl" | "handle";

  /** The authored colors of a spoon whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPOON_COLORS;

  /** The scene id, the dimensions to fix, the forms and the colors. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Omit<Extract<IHandToolDrawParams, { kind: "spoon" }>, "kind"> & {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured spoon.
   */
  export const REFERENCE: Readonly<
    Record<"length" | "bowl" | "gripDiameter" | "mass", number>
  > = {
    length: 0.15,
    bowl: 0.04,
    gripDiameter: 0.0095,
    mass: 0.04,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, handle and mass of a spoon. Its bowl is round. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass" | "bowlWidth">, PartMeasure>>
    > {
    /**
     * The handle in place of the round one: a part whose port `base` lies at the bowl, `+Y`
     * away from it, with the site `grip`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /** Mass, kilograms. Absent, the {@link REFERENCE} has its own and any other spoon weighs by its steel. */
    readonly kg?: number;

    /** The colors that differ from bare steel, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a spoon standing on its butt, its bowl toward `+Y`.
   *
   * It has `grip` below the bowl and `face`, the opening of the bowl toward `+Z`.
   *
   * @param params What differs from the reference.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSpoonPart(params, REFERENCE);
  }
}

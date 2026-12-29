import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FOREST_AXE_BANDS } from "../../../internal/hand-tool-geometry/FOREST_AXE_BANDS";
import { FOREST_AXE_COLORS } from "../../../internal/hand-tool-geometry/FOREST_AXE_COLORS";
import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import { LONG_IMPLEMENT_DRAW_UNITS } from "../../../internal/hand-tool-geometry/LONG_IMPLEMENT_DRAW_UNITS";
import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import { createForestAxeArchetype } from "../../../internal/hand-tool-geometry/createForestAxeArchetype";
import { detailForestAxe } from "../../../internal/hand-tool-geometry/detailForestAxe";
import { declareForestAxePart } from "../../../internal/tool-parts/declareForestAxePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a forest axe. */
export namespace AutoMovieArchetypeForestAxe {
  /**
   * Forest axe held by its handle and striking with its edge.
   *
   * @param params Measured poll inset and optional catalogue dimensions.
   * @param seed Draw omitted values inside the cited range.
   * @returns The declaration with its mass-sized handle and edge contacts.
   */
  export function create(
    { detail, ...params }: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeForestAxe.Affordance,
    LongImplementDrawDimension
  > {
    return dressModel(
      createForestAxeArchetype(params, seed),
      detail,
      [],
      detailForestAxe,
    );
  }

  /**
   * The affordance ids. The axe stands on its head with the handle up `+Y` and
   * the blade toward `+Z`:
   *
   * - `edge`: the edge at the head's `+Z` end, halfway up it,
   *   the working face that strikes. Its `+Y` points out along `+Z` and its
   *   `+X` up the edge, which is the head's height (`edge`) long.
   * - `grip`: the handle above the head, a bar both hands hold in a two-hand
   *   grip, the lead hand sliding along it. Its frame sits on the axis at the
   *   handle's middle, with `+X` up the handle and `+Y` toward `-Z`; any turn
   *   about it is the same grasp.
   */
  export type Affordance = "edge" | "grip";

  /**
   * The parts that have a color of their own:
   *
   * - `head`: the head.
   * - `handle`: the handle.
   */
  export type Colored = "head" | "handle";

  /** The authored colors of a forest axe whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = FOREST_AXE_COLORS;

  /**
   * The axe's sizes, of which `pollInset` is how far the poll projects behind the
   * back of the handle, and its colors.
   */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Pick<
    Extract<ILongImplementDrawParams, { kind: "forestAxe" }>,
    | "location"
    | "id"
    | "length"
    | "edge"
    | "headLength"
    | "headThickness"
    | "bitThickness"
    | "cheekLength"
    | "bow"
    | "headMass"
    | "handleDensity"
    | "mass"
  > & {
    pollInset: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "pollInset"
    | "edge"
    | "headLength"
    | "headThickness"
    | "bitThickness"
    | "cheekLength"
    | "bow"
    | "headMass"
    | "length"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LONG_IMPLEMENT_DRAW_UNITS;

  /** The published ranges of a forest axe. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = FOREST_AXE_BANDS;

  /**
   * Reference poll inset in metres, for display and for callers without a
   * measured poll inset.
   */
  export const REFERENCE: Readonly<Record<"pollInset", number>> = {
    pollInset: 0.02,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * Sizes, handle and masses of a forest axe. Absent sizes are the metric ones that the maker
   * and the retailer of {@link BANDS} print, or estimates.
   */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass" | "headMass">, PartMeasure>>
    > {
    /** Diameter of the handle, metres; 0.03 when absent. */
    readonly handleDiameter?: PartMeasure;
    /** Density of the handle wood in kilograms per cubic metre. */
    readonly handleDensity?: number;

    /**
     * Mass of the head by itself, kilograms. When absent, the printed head has 0.9 and any
     * other one weighs by its steel.
     */
    readonly headMass?: number;

    /**
     * A handle in place of its own. Its port `base` meets the top of the head with `+Y` up
     * the handle, and it has the site `grip`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the whole axe, kilograms. When absent, the printed axe has 1.2 and any other
     * one weighs by its matter.
     */
    readonly kg?: number;
  }

  /**
   * Declare a forest axe standing on its head with the handle up `+Y`.
   *
   * Its port `base` is at the origin. It has the sites `edge` and `grip`, as
   * {@link Affordance} describes them.
   *
   * @param params What differs from the printed axe.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareForestAxePart(params, REFERENCE);
  }
}

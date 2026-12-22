import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import { WORN_PROP_DRAW_BANDS } from "../../../internal/wearable-geometry/WORN_PROP_DRAW_BANDS";
import { WORN_PROP_DRAW_UNITS } from "../../../internal/wearable-geometry/WORN_PROP_DRAW_UNITS";
import type { WornPropDrawDimension } from "../../../internal/wearable-geometry/WornPropDrawDimension";
import { createSpectaclesArchetype } from "../../../internal/wearable-geometry/createSpectaclesArchetype";

/**
 * Constructs spectacles with a front bridge pinch, a rear nose socket, temple
 * and rim grips and two folding temple hinges.
 */
export namespace AutoMovieArchetypeSpectacles {
  /**
   * Build spectacles with the front at Z zero and temples extending toward
   * `-Z`.
   *
   * The `hold` faces `+Z` from the bridge. The `wear` socket faces `-Z` from
   * the back of the front at nose height. Each temple bends down toward its tip
   * and turns inward on its hinge about a vertical axis. The declaration stands
   * open; a folded pair is one whose two hinges stand at 90 degrees, and the
   * left temple then lies in front of the right.
   *
   * Without `style` the spectacles keep their plain dark lenses and full
   * height; `sunglasses` tint the lenses nearly opaque, and `reading` uses the
   * lens height given in `lensHeight`.
   *
   * @param params Source and measured dimensions for this item, and the lens
   *   style.
   * @param seed Stream for remaining catalogue measurements.
   * @returns A declaration with grip, wearing and hinge affordances.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSpectacles.Affordance,
    AutoMovieArchetypeSpectacles.Dimension
  > {
    return createSpectaclesArchetype(params, seed);
  }

  /**
   * Front bridge `hold`, rearward nose `wear` socket, `bridge` push site,
   * lateral `rimLeft` and `rimRight` pinches, `templeLeft` and `templeRight`
   * mid-temple grips, `templeTipLeft` and `templeTipRight` ear-hook ends, and
   * the `leftHinge` and `rightHinge` vertical-axis folds.
   */
  export type Affordance =
    | "hold"
    | "wear"
    | "bridge"
    | "rimLeft"
    | "rimRight"
    | "templeLeft"
    | "templeRight"
    | "templeTipLeft"
    | "templeTipRight"
    | "leftHinge"
    | "rightHinge";

  /**
   * Lens shape and tint of the spectacles. Absent: the plain eyeglass lens.
   *
   * - `eyeglasses`: full-height lenses and the plain tint.
   * - `sunglasses`: full-height lenses with a nearly opaque tint.
   * - `reading`: low lenses, which state their own `lensHeight`.
   */
  export type Style = "eyeglasses" | "sunglasses" | "reading";

  /** Front width and height and temple depth in metres. Mass is in kilograms. */
  export type Dimension = WornPropDrawDimension;

  /** Measurements the author must state: front width, thickness and mass. */
  export type Authored = "width" | "thickness" | "mass";

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WORN_PROP_DRAW_UNITS;

  /** Measured temple depth and front height, in metres. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = WORN_PROP_DRAW_BANDS.spectacles;

  /**
   * One authored layout for display and for callers without a measured pair of
   * spectacles. No product was weighed or measured for it. Pass it, or your
   * own, to {@link create}.
   */
  export const REFERENCE: Readonly<Record<Authored, number>> = {
    width: 0.14,
    thickness: 0.003,
    mass: 0.03,
  };

  /**
   * One authored lens height for the reading style and for callers without a
   * measured reading pair. No product was measured for it. Pass it with
   * `style: "reading"`.
   */
  export const READING_REFERENCE: Readonly<Record<"lensHeight", number>> = {
    lensHeight: 0.02,
  };

  /** Spans in metres, mass in kilograms and any grip share relative to height. */
  export interface IParams extends Record<Authored, number> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    /** Lens shape and tint; absent keeps the plain eyeglass lens. */
    style?: Style;
    /**
     * Clear height of the lens in metres. Required for `reading`; absent for
     * the other styles, whose lens height is the front height less two rim
     * borders.
     */
    lensHeight?: number;
  }
}

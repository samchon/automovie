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
   * the back of the front at nose height. Each temple turns inward on its
   * hinge about a vertical axis.
   *
   * Without `style` the spectacle lens keeps its plain dark swatch and
   * opacity; `sunglasses` gives it a nearly opaque tinted lens.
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

  /** Lens tint of the spectacles. Absent: the plain eyeglass lens. */
  export type Style = "eyeglasses" | "sunglasses";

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

  /** Spans in metres, mass in kilograms and any grip share relative to height. */
  export interface IParams extends Record<Authored, number> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    /** Lens tint; absent keeps the plain eyeglass lens. */
    style?: Style;
  }
}

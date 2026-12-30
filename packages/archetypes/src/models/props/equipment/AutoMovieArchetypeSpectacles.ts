import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareSpectaclesPart } from "../../../internal/hand-prop-parts/declareSpectaclesPart";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import { SPECTACLES_COLORS } from "../../../internal/wearable-geometry/SPECTACLES_COLORS";
import { SPECTACLES_OPACITIES } from "../../../internal/wearable-geometry/SPECTACLES_OPACITIES";
import { WORN_PROP_DRAW_BANDS } from "../../../internal/wearable-geometry/WORN_PROP_DRAW_BANDS";
import { WORN_PROP_DRAW_UNITS } from "../../../internal/wearable-geometry/WORN_PROP_DRAW_UNITS";
import type { WornPropDrawDimension } from "../../../internal/wearable-geometry/WornPropDrawDimension";
import { createSpectaclesArchetype } from "../../../internal/wearable-geometry/createSpectaclesArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Constructs spectacles with a front bridge pinch, a rear nose socket, temple
 * and rim grips and two folding temple hinges.
 */
export namespace AutoMovieArchetypeSpectacles {
  /**
   * Build spectacles with the front at Z zero and temples extending toward
   * `-Z`.
   *
   * The `grip` faces `+Z` from the bridge. The `wear` socket faces `-Z` from
   * the back of the front at nose height. Each temple bends down toward its tip
   * and turns inward on its hinge about a vertical axis. The declaration stands
   * open; a folded pair is one whose two hinges stand at 90 degrees, and the
   * left temple then lies in front of the right.
   *
   * Without `style` the spectacles keep their plain dark lenses and full
   * height; `sunglasses` tint the lenses nearly opaque, and `reading` uses the
   * lens height given in `lensHeight`.
   *
   * A temple length, front height or bridge left out takes the figure Ray-Ban
   * publishes for the RB2140. Each temple, folded alone, must pass the other
   * side's hinge, so a front narrower than its temples' straight run is reported.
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
    const { detail, ...own } = params;
    return dressModel(
      createSpectaclesArchetype(own, seed),
      detail,
      PROP_DETAILS.spectacles,
    );
  }

  /**
   * The spectacles as a composable part, at the sizes of {@link REFERENCE} and Ray-Ban's
   * figures where the author states no other.
   *
   * They stand as {@link create} stands them and have the same places and controls. The
   * reference mass holds for the reference sizes, and any other pair weighs by its matter
   * unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSpectaclesPart(params, REFERENCE, READING_REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the reference pair, metres, each as {@link IParams} explains it. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          | "width"
          | "thickness"
          | "depth"
          | "height"
          | "bridge"
          | "lensHeight"
          | "templeBend"
          | "templeHeight"
          | "tipHeight"
          | "noseHeight"
          | "templeHold"
          | "templeCut"
          | "padHeight",
          PartMeasure
        >
      >
    > {
    /** Colours of the built-in pieces, overriding only the named entries of {@link COLORS}. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * Lens shape; `eyeglasses` when absent. `reading` takes the lens height of
     * {@link READING_REFERENCE} where none is stated.
     */
    readonly style?: Style;

    /** Mass of the whole pair, kilograms. */
    readonly kg?: number;
  }

  /**
   * Front bridge `grip`, rearward nose `wear` socket, `bridgePush` on the bridge,
   * lateral `leftRimGrip` and `rightRimGrip` pinches, `leftTempleGrip` and
   * `rightTempleGrip` on the temples' straight run, `leftTempleTip` and
   * `rightTempleTip` at their ends behind the ears, and the hinges `leftTemple` and
   * `rightTemple`, which fold them about a vertical axis.
   */
  export type Affordance =
    | "grip"
    | "wear"
    | "bridgePush"
    | "leftRimGrip"
    | "rightRimGrip"
    | "leftTempleGrip"
    | "rightTempleGrip"
    | "leftTempleTip"
    | "rightTempleTip"
    | "leftTemple"
    | "rightTemple";

  /**
   * Lens shape and tint of the spectacles.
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
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = WORN_PROP_DRAW_BANDS.spectacles;

  /**
   * One layout for display and for callers without a measured pair of
   * spectacles. Its sizes are estimates that an author can state over. Pass it,
   * or your own, to {@link create}. Also carries a non-enumerable `reading`
   * variant entry with its required `lensHeight` for variant-keyed lookup.
   */
  export const REFERENCE: Readonly<Pick<IParams, Authored | "style">> =
    Object.defineProperty(
      {
        style: "eyeglasses" as const,
        width: 0.14,
        thickness: 0.003,
        mass: 0.03,
      },
      "reading",
      {
        value: {
          style: "reading",
          width: 0.14,
          thickness: 0.003,
          mass: 0.03,
          lensHeight: 0.02,
        },
      },
    );

  /**
   * One lens height for the reading style and for callers without a measured
   * reading pair. It is an estimate that an author can state over. Pass it with
   * `style: "reading"`.
   */
  export const READING_REFERENCE: Readonly<Record<"lensHeight", number>> = {
    lensHeight: 0.02,
  };

  /**
   * The parts that have a color of their own:
   *
   * - `frame`: the rims, the bridge and the temples.
   * - `lens`: both lenses.
   * - `pads`: the nose pads.
   */
  export type Colored = "frame" | "lens" | "pads";

  /** The authored colors of a pair of spectacles whose author states none. */
  export const COLORS: Readonly<
    Record<Style, Readonly<Record<Colored, string>>>
  > = SPECTACLES_COLORS;

  /** The parts that light passes through. */
  export type Clear = "lens" | "pads";

  /** How opaque the clear parts of each style are whose author states none. */
  export const OPACITIES: Readonly<
    Record<Style, Readonly<Record<Clear, number>>>
  > = SPECTACLES_OPACITIES;

  /** Spans in metres, mass in kilograms and any grip share relative to height. */
  export interface IParams
    extends AutoMovieArchetypeDetail.IOptions, Record<Authored, number> {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    /** Lens shape and tint. */
    style: Style;

    /** What differs from {@link COLORS} of its style, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What differs from {@link OPACITIES} of its style, from 0 to 1. */
    readonly opacities?: Readonly<Partial<Record<Clear, number>>>;

    /**
     * Clear height of the lens in metres. Required for `reading`; absent for
     * the other styles, whose lens height is the front height less two rim
     * borders.
     */
    lensHeight?: number;
    /** Front to temple tip in metres; the RB2140's when omitted. */
    depth?: number;
    /** Front height in metres; the RB2140's when omitted. */
    height?: number;
    /** Width between the rims in metres; the RB2140's when omitted. */
    bridge?: number;
    /** Front to the temple's bend in metres; 0.65 of `depth`. */
    templeBend?: number;
    /** Hinge height over the front's lower edge in metres; 0.7 of `height`. */
    templeHeight?: number;
    /** Height of the temple's tip in metres; 0.3 of `height`. */
    tipHeight?: number;
    /** Height at which the nose carries the pads in metres; 0.4 of `height`. */
    noseHeight?: number;
    /** Where a hand takes a temple, back from the front in metres; 0.6 of `templeBend`. */
    templeHold?: number;
    /** What a temple's long edges are cut by in metres; 0.2 of `thickness`. */
    templeCut?: number;
    /** Height of each pad in metres; two frame thicknesses when omitted. */
    padHeight?: number;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    style: kindsOf<Style>({
      eyeglasses: true,
      sunglasses: true,
      reading: true,
    }),
  } as const;
}

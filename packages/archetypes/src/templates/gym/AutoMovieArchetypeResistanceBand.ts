import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/templates/gym/animal-parts/PartMeasure";

import { declareResistanceBandPart } from "../../internal/templates/gym/gym-parts/declareResistanceBandPart";
import { RESISTANCE_BAND_UNITS } from "../../internal/templates/gym/strength-equipment/RESISTANCE_BAND_UNITS";
import { STRENGTH_COLORS } from "../../internal/templates/gym/strength-equipment/STRENGTH_COLORS";

/** An elastic band that a body draws out: a flat loop, or a tube with handles. */
export namespace AutoMovieArchetypeResistanceBand {
  /**
   * The affordance ids. Of either band:
   *
   * - `tread`: the top of what the feet hold down: a loop's near end or a tube's
   *   middle.
   *
   * Of a loop:
   *
   * - `near`, `far`: the two ends, each closed on by a hand.
   * - `nearLoop`, `farLoop`: with an `opening`, the round room inside each end, for
   *   a leg, a foot or a post.
   * - `swing`: the turn of the band about the vertical through its near end,
   *   degrees, positive counterclockwise from above.
   * - `aim`: the lift of the far end, degrees, positive upward; 90 is upright.
   * - `twist`: the turn of the band about its length, degrees.
   * - `stretch`: how far the far end is drawn out, metres.
   *
   * Of a tube:
   *
   * - `leftGrip`, `rightGrip`: the handles, at `+X` and `-X`.
   * - `leftSwing`, `leftAim`, `leftTwist` and `rightSwing`, `rightAim`, `rightTwist`:
   *   the same turns of each half about the middle.
   * - `leftStretch`, `rightStretch`: how far each half is drawn out, metres.
   */
  export type Affordance =
    | "tread"
    | "near" | "far" | "nearLoop" | "farLoop" | "swing" | "aim" | "twist" | "stretch"
    | "leftGrip" | "leftSwing" | "leftAim" | "leftTwist" | "leftStretch"
    | "rightGrip" | "rightSwing" | "rightAim" | "rightTwist" | "rightStretch";

  /** Every dimension of either band, described at the parameters of each. */
  export type Dimension =
    | "length" | "stretch" | "mass" | "pull"
    | "width" | "thickness" | "opening"
    | "diameter" | "handleLength" | "handleDiameter" | "strap" | "strapDiameter";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RESISTANCE_BAND_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /** The parameters of a loop, or of a tube, which has handles. */
  export type IParams = ILoopParams | ITubeParams;

  /**
   * The parts that have a color of their own:
   *
   * - `band`: the elastic.
   * - `handles`: a tube's handles and their straps.
   */
  export type Colored = "band" | "handles";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STRENGTH_COLORS.resistanceBand;

  /** What both state. Lengths are in metres. */
  export interface ICommonParams {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `resistanceBand` when absent. */
    id?: string;

    /** The whole band with its handles, kilograms. */
    mass: number;

    /**
     * Newtons that draw the band to twice its length, as makers state them. It draws the
     * `stretch` of the band back in proportion. Absent, that force is unknown.
     */
    pull?: number;
  }

  /** A closed flat band. */
  export interface ILoopParams
    extends ICommonParams {
    /** Between the middles of the two ends at rest. */
    length: number;

    /** Greatest length the far end is drawn out beyond rest. */
    stretch: number;

    /** Across the band. */
    width: number;

    /** Through one layer. */
    thickness: number;

    /** Clear distance between the two runs: a leg's thickness, or 0 laid flat. */
    opening: number;
  }

  /** A round tube with two handles. */
  export interface ITubeParams
    extends ICommonParams {
    /** The tube at rest, from end to end without its handles. */
    length: number;

    /** Greatest length each half is drawn out beyond rest. */
    stretch: number;

    /** Outer diameter of the tube. */
    diameter: number;

    /** Length of a handle. */
    handleLength: number;

    /** Diameter of a handle. */
    handleDiameter: number;

    /** From the end of the tube to the handle's axis. */
    strap: number;

    /** Thickness of the two straps a handle hangs on; half the handle's when absent. */
    strapDiameter?: number;
  }

  /** Reference loop band measurements in metres, kilograms and newtons. */
  export const REFERENCE = {
    length: 1.0414,
    stretch: 1.5,
    width: 0.04445,
    thickness: 0.004572,
    opening: 0,
    mass: 0.4,
    pull: 289,
  } as const;

  /** A resistance band as one part (flat loop or handled tube), metres, kilograms and newtons. */
  export interface IPartParams {
    readonly kind?: "loop" | "tube";
    readonly length?: PartMeasure;
    readonly stretch?: PartMeasure;
    readonly massKg?: PartMeasure;
    /** Newtons that draw the band to twice its length; absent leaves stretch stiffness unknown. */
    readonly pull?: PartMeasure;
    readonly width?: PartMeasure;
    readonly thickness?: PartMeasure;
    readonly opening?: PartMeasure;
    readonly diameter?: PartMeasure;
    readonly handleLength?: PartMeasure;
    readonly handleDiameter?: PartMeasure;
    readonly strap?: PartMeasure;
    readonly strapDiameter?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a resistance band as one part: a closed flat loop along `+Z` or a handled tube
   * along `X`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareResistanceBandPart(params);
  }
}

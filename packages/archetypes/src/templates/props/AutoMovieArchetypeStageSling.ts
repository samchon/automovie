import { STAGE_SLING_REFERENCE } from "../../internal/templates/props-equipment/stage-prop-parts/STAGE_SLING_REFERENCE";
import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMovieModelLine, IAutoMovieModelValue, IAutoMoviePartAssembly } from "@automovie/interface";
import type { ILongImplementDrawParams } from "../../internal/templates/props-equipment/hand-tool-geometry/ILongImplementDrawParams";
import { LONG_IMPLEMENT_DRAW_UNITS } from "../../internal/templates/props-equipment/hand-tool-geometry/LONG_IMPLEMENT_DRAW_UNITS";
import { STAGE_SLING_COLORS } from "../../internal/templates/props-equipment/hand-tool-geometry/STAGE_SLING_COLORS";
import { THROWERS_BANDS } from "../../internal/templates/props-equipment/handheld-accessories/THROWERS_BANDS";
import { declareStageSlingPart } from "../../internal/templates/props-equipment/stage-prop-parts/declareStageSlingPart";

/** An inert hand sling after a measured one. */
export namespace AutoMovieArchetypeStageSling {

  /**
   * The affordance ids. The sling hangs folded from the hand at the top, both
   * cords running down to the pouch at the origin:
   *
   * - `grip`: the finger loop where the cords meet the hand, on `+X`, a handle a
   *   finger hooks through in a hook grip, of the specified opening; any turn about it is
   *   the same grasp.
   * - `release`: the release cord's knot beside the loop on `-X`, held between
   *   the thumb and the first finger in a lateral grip and let go to throw.
   * - `pouch`: the pouch's top at the origin, an unrotated socket with `+Y` up
   *   where the stone sits.
   */
  export type Affordance = "grip" | "pouch" | "release";

  /**
   * The dimensions, metres and `mass` in kilograms: the `length` of the whole
   * sling laid out, the cord's `shaftDiameter`, the pouch's two sizes, the
   * finger `loop`'s opening and the release `knot`'s diameter. The author's own
   * values take the place of the published specimen's.
   */
  export type Dimension =
    | "loop"
    | "knot"
    | "length"
    | "mass"
    | "pouchLength"
    | "pouchWidth"
    | "shaftDiameter";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LONG_IMPLEMENT_DRAW_UNITS;

  /** The published figures of a sling. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = THROWERS_BANDS.sling;

  /** The scene id, the dimensions to fix and the colors. */
  export type IParams = Omit<Extract<ILongImplementDrawParams, { kind: "sling" }>, "kind"> & {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /** What has a color of its own: the `cord` with its loop and knot, and the `pouch`. */
  export type Colored = "cord" | "pouch";

  /** The authored colors of an implement whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STAGE_SLING_COLORS;

  /**
   * Reference loop, knot and mass in metres and kilograms, for display and for
   * callers without a measured sling.
   */
  export const REFERENCE: Readonly<Pick<IParams, "loop" | "knot" | "mass">> = STAGE_SLING_REFERENCE;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a hand sling is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Measured cord stiffness; stiff taut cords when absent. */
    readonly matter?: IAutoMovieModelLine.IMatter;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass of the sling, kilograms. */
    readonly kg?: number;
  }

  /** Declare a folded hand sling with `grip`, `release` and `pouch`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareStageSlingPart(params);
  }
}

import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { GROUND_TOOL_DRESSES } from "../../../internal/hand-tool-geometry/GROUND_TOOL_DRESSES";
import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import { LONG_IMPLEMENT_DRAW_UNITS } from "../../../internal/hand-tool-geometry/LONG_IMPLEMENT_DRAW_UNITS";
import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import { SHOVEL_COLORS } from "../../../internal/hand-tool-geometry/SHOVEL_COLORS";
import { createShovelArchetype } from "../../../internal/hand-tool-geometry/createShovelArchetype";
import { declareShovelPart } from "../../../internal/tool-parts/declareShovelPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a shovel with a D grip. */
export namespace AutoMovieArchetypeShovel {
  /**
   * Shovel resting on its blade edge with a two-hand shaft and top D grip.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    { detail, ...params }: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeShovel.Affordance,
    LongImplementDrawDimension
  > {
    return dressModel(
      createShovelArchetype(params, seed),
      detail,
      GROUND_TOOL_DRESSES.shovel,
    );
  }

  /**
   * The affordance ids. The shovel stands on its blade's edge with the shaft up
   * `+Y`:
   *
   * - `face`: the blade's lower edge at the model's origin, the working face that
   *   cuts into the ground. Its `+Y` points down and its `+X` along the blade's
   *   `width`. The blade is dished, its hollow toward `+Z`.
   * - `step`: the tread along the blade's top, a surface a foot presses, facing
   *   up.
   * - `supportGrip`: the shaft from the blade's top to the D grip's yoke, a bar
   *   both hands hold in a two-hand grip round the `shaftDiameter`. Its frame
   *   sits on the axis at the shaft's middle, with `+X` up the shaft and `+Y`
   *   toward `-Z`; any turn about it is the same grasp.
   * - `grip`: the D grip's cross bar at the top, its `crossbar` long along `X`, a
   *   handle one hand holds from above in a power grip, its fingers through the
   *   open yoke. Its frame is unrotated on the bar's axis, so `+X` runs along the
   *   bar.
   */
  export type Affordance = "face" | "step" | "grip" | "supportGrip";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "width"
    | "crossbar"
    | "length"
    | "mass"
    | "shaftDiameter"
    | "bladeHeight"
    | "gripHeight"
    | "sheet"
    | "dish"
    | "step"
    | "forkHeight"
    | "armThickness"
    | "armDepth"
    | "barDiameter";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LONG_IMPLEMENT_DRAW_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `blade`: the blade and its tread.
   * - `shaft`: the shaft.
   * - `grip`: the D grip with its yoke.
   */
  export type Colored = "blade" | "shaft" | "grip";

  /** The authored colors of a shovel whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SHOVEL_COLORS;

  /** The scene id, the dimensions to fix, the forms and the colors. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Omit<Extract<ILongImplementDrawParams, { kind: "shovel" }>, "kind"> & {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured shovel.
   */
  export const REFERENCE: Readonly<
    Record<"width" | "length" | "crossbar" | "shaftDiameter" | "mass", number>
  > = {
    width: 0.22,
    length: 1.12,
    crossbar: 0.11,
    shaftDiameter: 0.035,
    mass: 2.3,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, handle and mass of a shovel. Absent sizes are those of {@link REFERENCE} or estimates. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          Exclude<
            Dimension,
            "mass" | "forkHeight" | "armThickness" | "armDepth" | "barDiameter"
          >,
          PartMeasure
        >
      >
    > {
    /**
     * A handle in place of the shaft and its D grip. Its port `base` meets the top of the
     * blade with `+Y` up the shaft, and it has the sites `grip` and `supportGrip`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the whole shovel, kilograms. When absent, the reference shovel has the mass of
     * {@link REFERENCE} and any other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /**
   * Declare a shovel standing on the edge of its blade with the shaft up `+Y`.
   *
   * Its port `base` is at the origin. It has the sites `face`, `step`, `grip` and
   * `supportGrip`, as {@link Affordance} describes them.
   *
   * @param params What differs from the reference shovel.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareShovelPart(params, REFERENCE);
  }
}

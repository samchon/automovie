import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { BROOM_COLORS } from "../../../internal/hand-tool-geometry/BROOM_COLORS";
import { GROUND_TOOL_DRESSES } from "../../../internal/hand-tool-geometry/GROUND_TOOL_DRESSES";
import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import { LONG_IMPLEMENT_DRAW_UNITS } from "../../../internal/hand-tool-geometry/LONG_IMPLEMENT_DRAW_UNITS";
import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import { createBroomArchetype } from "../../../internal/hand-tool-geometry/createBroomArchetype";
import { declareBroomPart } from "../../../internal/tool-parts/declareBroomPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a broom for two hands. */
export namespace AutoMovieArchetypeBroom {
  /**
   * Broom with a low brushing head and a two-hand shaft.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    { detail, ...params }: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBroom.Affordance,
    LongImplementDrawDimension
  > {
    return dressModel(
      createBroomArchetype(params, seed),
      detail,
      GROUND_TOOL_DRESSES.broom,
    );
  }

  /**
   * The affordance ids. The broom stands on its head with the shaft up `+Y`:
   *
   * - `face`: the bristles' underside at the model's origin, the working face
   *   that sweeps the floor. Its `+Y` points down, out of the bristles, and its
   *   `+X` along the measured head.
   * - `grip`: the whole shaft above the head, a bar both hands hold at
   *   places along it in a two-hand grip round the `shaftDiameter`. Its frame
   *   sits on the axis at the shaft's middle, with `+X` up the shaft and `+Y`
   *   toward `-Z`; any turn about it is the same grasp.
   * - `upperGrip`, `lowerGrip`: the two hands' places on the shaft, at
   *   `upperGripHeight` and `lowerGripHeight` above the floor. Each is a power
   *   grip round the `shaftDiameter`, facing as `grip`.
   * - `lean`: the hinge at the bristles' roots about `X`, by which they lean as far
   *   as the author states. Only a broom with a stated `lean` has it.
   */
  export type Affordance = "face" | "grip" | "upperGrip" | "lowerGrip" | "lean";

  /** The author's measurements, `mass` in kilograms and the rest in metres. */
  export type Dimension =
    | "width"
    | "length"
    | "mass"
    | "shaftDiameter"
    | "upperGripHeight"
    | "lowerGripHeight"
    | "headHeight"
    | "headDepth"
    | "bristle"
    | "tuft"
    | "tuftPitch";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LONG_IMPLEMENT_DRAW_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `head`: the block.
   * - `bristles`: the bristles.
   * - `shaft`: the shaft.
   */
  export type Colored = "head" | "bristles" | "shaft";

  /** The authored colors of a broom whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = BROOM_COLORS;

  /** The scene id, the dimensions to fix, the forms and the colors. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Omit<Extract<ILongImplementDrawParams, { kind: "broom" }>, "kind"> & {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured broom.
   */
  export const REFERENCE: Readonly<
    Record<
      "width" | "length" | "shaftDiameter" | "upperGripHeight" | "lowerGripHeight" | "mass",
      number
    >
  > = {
    width: 0.3,
    length: 1.56,
    shaftDiameter: 0.025,
    upperGripHeight: 1.16,
    lowerGripHeight: 0.86,
    mass: 0.7,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, shaft and mass of a broom. Absent sizes are those of {@link REFERENCE} or estimates. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass" | "tuft" | "tuftPitch">, PartMeasure>>
    > {
    /** How far the bristles lean about their roots to either side, degrees; stiff when absent. */
    readonly lean?: PartMeasure;

    /**
     * A shaft in place of its own. Its port `base` meets the top of the head with `+Y` up the
     * shaft, and it has the sites `grip`, `upperGrip` and `lowerGrip`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the whole broom, kilograms. When absent, the reference broom has the mass of
     * {@link REFERENCE} and any other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /**
   * Declare a broom standing on its bristles with the shaft up `+Y`.
   *
   * Its port `base` is at the origin. It has the sites `face`, `grip`, `upperGrip` and
   * `lowerGrip` and, where `lean` is stated, the control `lean`, as {@link Affordance}
   * describes them.
   *
   * @param params What differs from the reference broom.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBroomPart(params, REFERENCE);
  }
}

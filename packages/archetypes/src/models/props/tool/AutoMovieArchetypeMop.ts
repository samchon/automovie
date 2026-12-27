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
import { MOP_COLORS } from "../../../internal/hand-tool-geometry/MOP_COLORS";
import { createMopArchetype } from "../../../internal/hand-tool-geometry/createMopArchetype";
import { declareMopPart } from "../../../internal/tool-parts/declareMopPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a flat mop whose pad turns on its shaft. */
export namespace AutoMovieArchetypeMop {
  /**
   * Flat mop with a wide pad on a two-hand shaft. The pad turns on a cross, so it
   * stays flat while the shaft leans. The `upperGrip` and `lowerGrip` handles on
   * the clear shaft take the two hands of a floor stroke.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    { detail, ...params }: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMop.Affordance,
    LongImplementDrawDimension
  > {
    return dressModel(
      createMopArchetype(params, seed),
      detail,
      GROUND_TOOL_DRESSES.mop,
    );
  }

  /**
   * The affordance ids. The mop stands on its pad with the shaft up `+Y`:
   *
   * - `face`: the pad's underside at the model's origin, the working face that
   *   wipes the floor. Its `+Y` points down and its `+X` along the measured
   *   pad.
   * - `tilt`, `roll`: the hinges of the pad's cross, about `X` and about `Z`,
   *   each up to `swivel` degrees either way. `face` rides both.
   * - `grip`: the whole shaft above the pad's cross, a bar both hands hold in a
   *   two-hand grip round the `shaftDiameter`, framed at its middle with `+X`
   *   up the shaft and `+Y` toward `-Z`.
   * - `upperGrip`, `lowerGrip`: the two hands' places on the shaft for a floor
   *   stroke, at `upperGripHeight` and `lowerGripHeight` above the floor. Each
   *   is a handle a hand holds in a power grip, with `+X` up the shaft and `+Y`
   *   toward `-Z`.
   *
   * Any turn about the shaft is the same grasp.
   */
  export type Affordance =
    | "face"
    | "tilt"
    | "roll"
    | "grip"
    | "upperGrip"
    | "lowerGrip";

  /**
   * The author's measurements, `mass` in kilograms, `swivel` in degrees and the
   * rest in metres.
   */
  export type Dimension =
    | "width"
    | "length"
    | "mass"
    | "shaftDiameter"
    | "upperGripHeight"
    | "lowerGripHeight"
    | "headHeight"
    | "headDepth"
    | "swivel"
    | "crossSize"
    | "crossHeight"
    | "footWidth"
    | "footHeight";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LONG_IMPLEMENT_DRAW_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `pad`: the pad.
   * - `joint`: the cross and its foot.
   * - `shaft`: the shaft.
   */
  export type Colored = "pad" | "joint" | "shaft";

  /** The authored colors of a flat mop whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = MOP_COLORS;

  /** The scene id, the dimensions to fix, the forms and the colors. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Omit<Extract<ILongImplementDrawParams, { kind: "mop" }>, "kind"> & {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured mop.
   */
  export const REFERENCE: Readonly<
    Record<
      "width" | "length" | "shaftDiameter" | "upperGripHeight" | "lowerGripHeight" | "mass",
      number
    >
  > = {
    width: 0.3,
    length: 1.39,
    shaftDiameter: 0.025,
    upperGripHeight: 1.02,
    lowerGripHeight: 0.75,
    mass: 0.7,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, shaft and mass of a flat mop. Absent sizes are those of {@link REFERENCE} or estimates. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          Exclude<
            Dimension,
            "mass" | "crossSize" | "crossHeight" | "footWidth" | "footHeight"
          >,
          PartMeasure
        >
      >
    > {
    /**
     * A shaft in place of its own. Its port `base` meets the pad's joint with `+Y` up the
     * shaft, and it has the sites `grip`, `upperGrip` and `lowerGrip`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the whole mop, kilograms. When absent, the reference mop has the mass of
     * {@link REFERENCE} and any other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /**
   * Declare a flat mop standing on its pad with the shaft up `+Y`.
   *
   * Its port `base` is at the origin. It has the sites `face`, `grip`, `upperGrip` and
   * `lowerGrip` and the controls `tilt` and `roll`, as {@link Affordance} describes them.
   *
   * @param params What differs from the reference mop.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareMopPart(params, REFERENCE);
  }
}

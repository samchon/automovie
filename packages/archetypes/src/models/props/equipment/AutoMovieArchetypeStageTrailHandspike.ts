import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIELD_IMPLEMENTS_BANDS } from "../../../internal/hand-tool-geometry/FIELD_IMPLEMENTS_BANDS";
import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import { LONG_IMPLEMENT_DRAW_UNITS } from "../../../internal/hand-tool-geometry/LONG_IMPLEMENT_DRAW_UNITS";
import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import { STAGE_TRAIL_HANDSPIKE_BUILD } from "../../../internal/hand-tool-geometry/STAGE_TRAIL_HANDSPIKE_BUILD";
import { STAGE_TRAIL_HANDSPIKE_COLORS } from "../../../internal/hand-tool-geometry/STAGE_TRAIL_HANDSPIKE_COLORS";
import { createStageTrailHandspikeArchetype } from "../../../internal/hand-tool-geometry/createStageTrailHandspikeArchetype";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import { declareStageTrailHandspikePart } from "../../../internal/stage-prop-parts/declareStageTrailHandspikePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** An inert trail handspike of a field carriage. */
export namespace AutoMovieArchetypeStageTrailHandspike {
  /**
   * A hickory lever with a conical foot, an iron stop through the foot and a ring
   * on a strap near its small end.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    params: AutoMovieArchetypeStageTrailHandspike.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageTrailHandspike.Affordance,
    LongImplementDrawDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createStageTrailHandspikeArchetype(own, seed),
      detail,
      PROP_DETAILS.handspike,
    );
  }

  /**
   * The affordance ids. The handspike stands along `+Y` with its conical lower
   * end at the origin:
   *
   * - `face`: the lower end at the origin, the face set under a gun's trail to
   *   lever it, its `+Y` pointing down out of the end.
   * - `grip`: the long taper above the cone, a bar both hands hold in a
   *   two-hand grip round its mean diameter, framed at its middle with `+X` up
   *   the lever and `+Y` toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "grip";

  /**
   * The overall `length`, the cone's length, the three diameters and the stop's
   * place in metres, and the `mass` in kilograms.
   */
  export type Dimension =
    | "length"
    | "mass"
    | "footLength"
    | "lowerDiameter"
    | "largestDiameter"
    | "upperDiameter"
    | "stopHeight"
    | "stopReach";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LONG_IMPLEMENT_DRAW_UNITS;

  /** The published figures of a trail handspike. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = FIELD_IMPLEMENTS_BANDS.trailHandspike;

  /** The scene id, the dimensions to fix, the build and the colors. */
  export type IParams = Omit<Extract<ILongImplementDrawParams, { kind: "trailHandspike" }>, "kind"> & AutoMovieArchetypeDetail.IOptions & {
    /** What differs from {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /** How the implement is made. */
  export interface IBuild {
    /** The stop's thickness, metres. */
    stop: number;

    /** The thickness of the strap's plate, metres. */
    plate: number;

    /** The strap's width along the lever, metres. */
    strap: number;

    /** From the lever's upper end down to the strap's foot, metres. */
    strapInset: number;

    /** From the ring's middle to the middle of its bar, metres. */
    ring: number;

    /** The radius of the ring's bar, metres. */
    bar: number;
  }

  /** The build of an implement whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = STAGE_TRAIL_HANDSPIKE_BUILD;

  /** What has a color of its own: the `lever` with its foot, and the `iron` of stop, strap and ring. */
  export type Colored = "lever" | "iron";

  /** The authored colors of an implement whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STAGE_TRAIL_HANDSPIKE_COLORS;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a trail handspike is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What differs from {@link BUILD}. */
    readonly build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Total mass of the handspike, kilograms. */
    readonly kg?: number;
  }

  /** Declare a trail handspike standing along `+Y` with `face` and `grip`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareStageTrailHandspikePart(params);
  }
}

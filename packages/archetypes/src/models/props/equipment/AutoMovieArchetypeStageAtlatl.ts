import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { ATLATL_SPUR } from "../../../internal/hand-tool-geometry/ATLATL_SPUR";
import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import { LONG_IMPLEMENT_DRAW_UNITS } from "../../../internal/hand-tool-geometry/LONG_IMPLEMENT_DRAW_UNITS";
import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import { STAGE_ATLATL_BUILD } from "../../../internal/hand-tool-geometry/STAGE_ATLATL_BUILD";
import { STAGE_ATLATL_COLORS } from "../../../internal/hand-tool-geometry/STAGE_ATLATL_COLORS";
import { createStageAtlatlArchetype } from "../../../internal/hand-tool-geometry/createStageAtlatlArchetype";
import { THROWERS_BANDS } from "../../../internal/handheld-accessories/THROWERS_BANDS";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import { declareStageAtlatlPart } from "../../../internal/stage-prop-parts/declareStageAtlatlPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** An inert atlatl after a measured Basketmaker thrower. */
export namespace AutoMovieArchetypeStageAtlatl {
  /**
   * A flat spear-thrower with a handle at its butt and a spur near its end.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    params: AutoMovieArchetypeStageAtlatl.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageAtlatl.Affordance,
    LongImplementDrawDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createStageAtlatlArchetype(own, seed),
      detail,
      PROP_DETAILS.atlatl,
    );
  }

  /**
   * The affordance ids. The thrower lies along `+Y` from its butt at the
   * origin:
   *
   * - `grip`: the handle at the butt, the `gripSetback` from the butt, a handle
   *   one hand holds in a power grip across the shaft's `thickness`, framed at
   *   its middle with `+X` up the shaft and `+Y` toward `-Z`; the grasp exists
   *   at one turn only.
   * - `spur`: the point of the hook `spurSetback` short of the far end, `spurRise`
   *   above the shaft's `+Z` face, a socket that enters the dart's butt. Its
   *   `+Y` points back along the shaft toward the butt.
   */
  export type Affordance = "grip" | "spur";

  /**
   * The dimensions, metres and `mass` in kilograms: the overall `length`, the
   * shaft's `width` and `thickness`, the spur's setback from the far end and the
   * length of the handle from the butt. The author's own values take the place
   * of the published specimen's. `spurRise`, `spurLength` and `spurWidth` are
   * the spur's height over the face, its length along the shaft and its width.
   */
  export type Dimension =
    | "thickness"
    | "gripSetback"
    | "length"
    | "mass"
    | "spurSetback"
    | "spurRise"
    | "spurLength"
    | "spurWidth"
    | "width";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LONG_IMPLEMENT_DRAW_UNITS;

  /** The published figures of an atlatl. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = THROWERS_BANDS.atlatl;

  /**
   * One complete layout for display and for callers without a measured atlatl.
   * Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...ATLATL_SPUR,
    thickness: 0.012,
    mass: 0.2,
  };

  /** The scene id, the dimensions to fix, the build and the colors. */
  export type IParams = Omit<Extract<ILongImplementDrawParams, { kind: "atlatl" }>, "kind"> & AutoMovieArchetypeDetail.IOptions & {
    /** What differs from {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /** How the implement is made. */
  export interface IBuild {
    /** How long the spur's undercut point is, a share of the spur's length. */
    point: number;
  }

  /** The build of an implement whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = STAGE_ATLATL_BUILD;

  /** What has a color of its own: the `shaft` and the `spur`. */
  export type Colored = "shaft" | "spur";

  /** The authored colors of an implement whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STAGE_ATLATL_COLORS;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What an atlatl is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What differs from {@link BUILD}. */
    readonly build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass of the atlatl, kilograms. */
    readonly kg?: number;
  }

  /** Declare an atlatl standing along `+Y` with `grip` and `spur`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareStageAtlatlPart(params);
  }
}

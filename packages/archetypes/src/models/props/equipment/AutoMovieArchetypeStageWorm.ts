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
import { STAGE_WORM_BUILD } from "../../../internal/hand-tool-geometry/STAGE_WORM_BUILD";
import { STAGE_WORM_COLORS } from "../../../internal/hand-tool-geometry/STAGE_WORM_COLORS";
import { createStageWormArchetype } from "../../../internal/hand-tool-geometry/createStageWormArchetype";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import { declareStageWormPart } from "../../../internal/stage-prop-parts/declareStageWormPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** An inert worm of a 6-pdr field gun. */
export namespace AutoMovieArchetypeStageWorm {
  /**
   * An iron worm of two pointed branches with its socket on a staff.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    params: AutoMovieArchetypeStageWorm.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageWorm.Affordance,
    LongImplementDrawDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createStageWormArchetype(own, seed),
      detail,
      PROP_DETAILS.worm,
    );
  }

  /**
   * The affordance ids. The worm stands along `+Y` with its iron coil at the
   * origin:
   *
   * - `face`: the origin between the two branches' points, the working end that
   *   draws a charge out of the bore, its `+Y` pointing down along the tool.
   * - `grip`: the ash staff above the iron, a bar both hands hold in a
   *   two-hand grip round its `shaftDiameter`, framed at its middle with `+X` up the
   *   staff and `+Y` toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "grip";

  /**
   * The overall `length`, the staff's `shaftDiameter` and the iron's sizes in
   * metres, and the whole `mass` and the iron's in kilograms.
   */
  export type Dimension =
    | "length"
    | "mass"
    | "shaftDiameter"
    | "ironLength"
    | "socketLength"
    | "socketDiameter"
    | "neckDiameter"
    | "coilDiameter"
    | "branchDiameter"
    | "ironMass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LONG_IMPLEMENT_DRAW_UNITS;

  /** The published figures of a worm. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = FIELD_IMPLEMENTS_BANDS.worm;

  /** The scene id, the dimensions to fix, the build and the colors. */
  export type IParams = Omit<Extract<ILongImplementDrawParams, { kind: "worm" }>, "kind"> & AutoMovieArchetypeDetail.IOptions & {
    /** What differs from {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /** How the implement is made. */
  export interface IBuild {
    /** How many turns each branch winds. */
    turns: number;

    /** The height the branches wind up to, a share of their room below the socket. */
    wound: number;

    /** The length of a branch's point, in branch diameters. */
    point: number;

    /** The radius of the blunt end of that point, in branch diameters. */
    tip: number;

    /** How thick a branch is over its point, a share of its greatest thickness. */
    taper: number;
  }

  /** The build of an implement whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = STAGE_WORM_BUILD;

  /** What has a color of its own: the `staff` and the `iron`. */
  export type Colored = "staff" | "iron";

  /** The authored colors of an implement whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STAGE_WORM_COLORS;

  /** A size of a part in metres or kilograms, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a field gun worm is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What differs from {@link BUILD}. */
    readonly build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Total mass of the worm and staff, kilograms. */
    readonly kg?: number;
  }

  /** Declare a field gun worm standing along `+Y` with `face` and `grip`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareStageWormPart(params);
  }
}

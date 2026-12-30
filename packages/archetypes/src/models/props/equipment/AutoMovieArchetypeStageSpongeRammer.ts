import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIELD_IMPLEMENTS_BANDS } from "../../../internal/hand-tool-geometry/FIELD_IMPLEMENTS_BANDS";
import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import { LONG_IMPLEMENT_DRAW_UNITS } from "../../../internal/hand-tool-geometry/LONG_IMPLEMENT_DRAW_UNITS";
import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import { STAGE_SPONGE_RAMMER_BUILD } from "../../../internal/hand-tool-geometry/STAGE_SPONGE_RAMMER_BUILD";
import { STAGE_SPONGE_RAMMER_COLORS } from "../../../internal/hand-tool-geometry/STAGE_SPONGE_RAMMER_COLORS";
import { createStageSpongeRammerArchetype } from "../../../internal/hand-tool-geometry/createStageSpongeRammerArchetype";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import { declareStageSpongeRammerPart } from "../../../internal/stage-prop-parts/declareStageSpongeRammerPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** An inert sponge and rammer of a 6-pdr field gun. */
export namespace AutoMovieArchetypeStageSpongeRammer {
  /**
   * A rammer head and a woollen sponge on the two ends of one staff.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    params: AutoMovieArchetypeStageSpongeRammer.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageSpongeRammer.Affordance,
    LongImplementDrawDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createStageSpongeRammerArchetype(own, seed),
      detail,
      PROP_DETAILS.spongeRammer,
    );
  }

  /**
   * The affordance ids. The implement stands along `+Y` with the rammer head at
   * the origin and the sponge at the top:
   *
   * - `face`, `rammer`: the rammer head's end at the origin, the working face
   *   that drives a charge home, its `+Y` pointing down out of the head. Both
   *   ids name the same place.
   * - `tip`, `sponge`: the sponge's end at the implement's `length`, the face
   *   that swabs the bore, its `+Y` pointing up out of the end. Both ids name
   *   the same place.
   * - `grip`: the ash staff between the two heads, a bar both hands hold in a
   *   two-hand grip round its `shaftDiameter`, framed at its middle with `+X` up the
   *   staff and `+Y` toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "grip" | "tip" | "rammer" | "sponge";

  /**
   * The overall `length`, the staff's `shaftDiameter` and the two heads' sizes in
   * metres, and the whole `mass` and the wool's in kilograms.
   */
  export type Dimension =
    | "length"
    | "mass"
    | "shaftDiameter"
    | "rammerLength"
    | "rammerDiameter"
    | "neckDiameter"
    | "spongeLength"
    | "spongeDiameter"
    | "loops"
    | "woolMass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LONG_IMPLEMENT_DRAW_UNITS;

  /** The published figures of a sponge and rammer. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = FIELD_IMPLEMENTS_BANDS.spongeRammer;

  /** The scene id, the dimensions to fix, the build and the colors. */
  export type IParams = Omit<Extract<ILongImplementDrawParams, { kind: "spongeRammer" }>, "kind"> & AutoMovieArchetypeDetail.IOptions & {
    /** Measured indentation of the wool. Omit for a rigid surface. */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;

    /** What differs from {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /** How the implement is made. */
  export interface IBuild {
    /** How long the rammer head's neck is, a share of the head's length. */
    neck: number;
  }

  /** The build of an implement whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = STAGE_SPONGE_RAMMER_BUILD;

  /** What has a color of its own: the `staff`, the `rammer` head and the woollen `sponge`. */
  export type Colored = "staff" | "rammer" | "sponge";

  /** The authored colors of an implement whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STAGE_SPONGE_RAMMER_COLORS;

  /** A size of a part in metres or kilograms, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a sponge and rammer is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Measured indentation of the wool. Omit for a rigid surface. */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;

    /** What differs from {@link BUILD}. */
    readonly build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Total mass of the implement, kilograms. */
    readonly kg?: number;
  }

  /** Declare a sponge and rammer standing along `+Y` with `face`, `rammer`, `grip`, `tip` and `sponge`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareStageSpongeRammerPart(params);
  }
}

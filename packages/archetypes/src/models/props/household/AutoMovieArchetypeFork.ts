import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { CUTLERY_DRESSES } from "../../../internal/hand-tool-geometry/CUTLERY_DRESSES";
import { FORK_COLORS } from "../../../internal/hand-tool-geometry/FORK_COLORS";
import { HAND_TOOL_DRAW_UNITS } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_UNITS";
import type { HandToolDrawDimension } from "../../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { IHandToolDrawParams } from "../../../internal/hand-tool-geometry/IHandToolDrawParams";
import { TOOL_BANDS } from "../../../internal/hand-tool-geometry/TOOL_BANDS";
import { createForkArchetype } from "../../../internal/hand-tool-geometry/createForkArchetype";
import { detailFork } from "../../../internal/hand-tool-geometry/detailFork";
import { declareForkPart } from "../../../internal/household-parts/declareForkPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a steel fork with a precision grip and axial tines contact. */
export namespace AutoMovieArchetypeFork {
  /**
   * Build a steel fork with its butt at Y zero and its parted tines, four unless
   * the author states another number, toward `+Y`.
   *
   * @param params Source location and measured inputs for this specimen.
   * @param seed Select omitted catalogue values where available.
   * @returns A model declaration with the working face and grip.
   */
  export function create(
    { detail, ...params }: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFork.Affordance,
    HandToolDrawDimension
  > {
    const model = createForkArchetype(params, seed);
    if (detail !== "high") return model;
    const { form, group } = detailFork(params);
    const dressed = dressModel(model, detail, CUTLERY_DRESSES.steel);
    return {
      ...dressed,
      groups: [
        ...(dressed.groups ?? []),
        { ...group, atFirst: { drawings: [{ part: "tines", form }] } },
      ],
    };
  }

  /** Precision `grip` near the tines and axial `face` at their positive-Y tip. */
  export type Affordance = "face" | "grip";

  /** The dimensions a fork reads, metres and kilograms. */
  export type Dimension =
    | "blade"
    | "bladeWidth"
    | "tineLength"
    | "sheet"
    | "gripDiameter"
    | "gripLength"
    | "length"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HAND_TOOL_DRAW_UNITS;

  /** The published figures of a fork. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = TOOL_BANDS.fork;

  /**
   * The parts that have a color of their own:
   *
   * - `tines`: the plate with its tines.
   * - `handle`: the handle.
   */
  export type Colored = "tines" | "handle";

  /** The authored colors of a fork whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = FORK_COLORS;

  /** The scene id, the dimensions to fix, the forms and the colors. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Omit<Extract<IHandToolDrawParams, { kind: "fork" }>, "kind"> & {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /**
   * Reference blade and grip measurements in metres, for display and for
   * callers without a measured fork.
   */
  export const REFERENCE: Readonly<
    Record<"blade" | "bladeWidth" | "gripDiameter", number>
  > = {
    blade: 0.045,
    bladeWidth: 0.025,
    gripDiameter: 0.0095,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, tines, handle and mass of a fork. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** How many tines it has; four when absent. */
    readonly tines?: number;

    /** Width of a gap by that of a tine; 1 when absent. */
    readonly tineGap?: number;

    /**
     * The handle in place of the round one: a part whose port `base` lies at the blade, `+Y`
     * away from it, with the site `grip`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /** Mass, kilograms. Absent, the fork of {@link BANDS} has its own and any other one weighs by its steel. */
    readonly kg?: number;

    /** The colors that differ from bare steel, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a fork standing on its butt with its tines along `+Y`.
   *
   * It has `grip` below the blade and `face` at the ends of the tines.
   *
   * @param params What differs from the published fork.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareForkPart(params, REFERENCE);
  }
}

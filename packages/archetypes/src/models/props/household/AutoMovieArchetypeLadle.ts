import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { CUTLERY_DRESSES } from "../../../internal/hand-tool-geometry/CUTLERY_DRESSES";
import { HAND_TOOL_DRAW_UNITS } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_UNITS";
import type { HandToolDrawDimension } from "../../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { IHandToolDrawParams } from "../../../internal/hand-tool-geometry/IHandToolDrawParams";
import { LADLE_COLORS } from "../../../internal/hand-tool-geometry/LADLE_COLORS";
import { TOOL_BANDS } from "../../../internal/hand-tool-geometry/TOOL_BANDS";
import { createLadleArchetype } from "../../../internal/hand-tool-geometry/createLadleArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a steel hook ladle with a pinch grip and a hollow bowl. */
export namespace AutoMovieArchetypeLadle {
  /**
   * Build a ladle with its hook at Y zero and its bowl toward `+Y`.
   *
   * The hollow bowl opens by its `face` toward `+Z`. The
   * precision `grip` faces `-Z` near the bowl end of the shaft.
   *
   * @param params Source location and measured inputs for this specimen.
   * @param seed Select omitted catalogue values where available.
   * @returns A model declaration with the working face and grip.
   */
  export function create(
    { detail, ...params }: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLadle.Affordance,
    HandToolDrawDimension
  > {
    return dressModel(
      createLadleArchetype(params, seed),
      detail,
      CUTLERY_DRESSES.ladle,
    );
  }

  /** Precision handle `grip` and positive-Z bowl `face`. */
  export type Affordance = "face" | "grip";

  /** The dimensions a ladle reads, metres and kilograms. */
  export type Dimension =
    | "bowl"
    | "bowlWidth"
    | "bowlDepth"
    | "sheet"
    | "hook"
    | "gripDiameter"
    | "gripLength"
    | "length"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HAND_TOOL_DRAW_UNITS;

  /** The published figures of a ladle. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = TOOL_BANDS.ladle;

  /**
   * The parts that have a color of their own:
   *
   * - `bowl`: the bowl.
   * - `handle`: the handle and its hook.
   */
  export type Colored = "bowl" | "handle";

  /** The authored colors of a ladle whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = LADLE_COLORS;

  /** The scene id, the dimensions to fix, the forms and the colors. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Omit<Extract<IHandToolDrawParams, { kind: "ladle" }>, "kind"> & {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /**
   * Reference handle grip diameter in metres, for display and for callers
   * without a measured ladle.
   */
  export const REFERENCE: Readonly<Record<"gripDiameter", number>> = {
    gripDiameter: 0.0095,
  };
}

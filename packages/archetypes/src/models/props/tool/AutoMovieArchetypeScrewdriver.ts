import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { HAND_TOOL_DRAW_UNITS } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_UNITS";
import { HAND_TOOL_DRESSES } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRESSES";
import type { HandToolDrawDimension } from "../../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { IHandToolDrawParams } from "../../../internal/hand-tool-geometry/IHandToolDrawParams";
import { SCREWDRIVER_COLORS } from "../../../internal/hand-tool-geometry/SCREWDRIVER_COLORS";
import { TOOL_BANDS } from "../../../internal/hand-tool-geometry/TOOL_BANDS";
import { createScrewdriverArchetype } from "../../../internal/hand-tool-geometry/createScrewdriverArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs an axial screwdriver with a round handle and shank tip. */
export namespace AutoMovieArchetypeScrewdriver {
  /**
   * Build a screwdriver with its handle from Y zero and shank along `+Y`.
   *
   * The power `grip` faces `-Z` and wraps the round handle. The axial `face`
   * sits at the far end of the shank, on a crossed or a flat point.
   *
   * @param params Source location and measured inputs for this specimen.
   * @param seed Select omitted catalogue values where available.
   * @returns A model declaration with the working face and grip.
   */
  export function create(
    { detail, ...params }: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeScrewdriver.Affordance,
    HandToolDrawDimension
  > {
    return dressModel(
      createScrewdriverArchetype(params, seed),
      detail,
      HAND_TOOL_DRESSES.screwdriver,
    );
  }

  /** Round power `grip` and axial `face` at the positive-Y shank tip. */
  export type Affordance = "face" | "grip";

  /**
   * The dimensions a screwdriver reads, its shank's length as `blade`, metres
   * and kilograms.
   */
  export type Dimension =
    | "blade"
    | "shankDiameter"
    | "tipLength"
    | "tipThickness"
    | "tipWidth"
    | "tipEdge"
    | "gripDiameter"
    | "gripLength"
    | "length"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HAND_TOOL_DRAW_UNITS;

  /** The published figures of a screwdriver. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = TOOL_BANDS.screwdriver;

  /**
   * The parts that have a color of their own:
   *
   * - `shank`: the shank and its point.
   * - `handle`: the handle.
   */
  export type Colored = "shank" | "handle";

  /** The authored colors of a screwdriver whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SCREWDRIVER_COLORS;

  /** The scene id, the dimensions to fix, the forms and the colors. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Omit<Extract<IHandToolDrawParams, { kind: "screwdriver" }>, "kind"> & {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /**
   * Reference handle grip diameter in metres, for display and for callers
   * without a measured screwdriver handle.
   */
  export const REFERENCE: Readonly<Record<"gripDiameter", number>> = {
    gripDiameter: 0.035,
  };
}

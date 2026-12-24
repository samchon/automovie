import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { HandToolDrawDimension } from "../../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { IHandToolDrawParams } from "../../../internal/hand-tool-geometry/IHandToolDrawParams";
import { createScrewdriverArchetype } from "../../../internal/hand-tool-geometry/createScrewdriverArchetype";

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
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeScrewdriver.Affordance,
    HandToolDrawDimension
  > {
    return createScrewdriverArchetype(params, seed);
  }

  /** Round power `grip` and axial `face` at the positive-Y shank tip. */
  export type Affordance = "face" | "grip";

  /**
   * The dimensions a screwdriver reads, its shank's length as `blade`, as
   * `AutoMovieArchetypeTool.Dimension` states them.
   */
  export type Dimension =
    | "blade"
    | "shankDiameter"
    | "tipLength"
    | "tipThickness"
    | "gripDiameter"
    | "gripLength"
    | "length"
    | "mass";

  export type IParams = Omit<Extract<IHandToolDrawParams, { kind: "screwdriver" }>, "kind">;
}

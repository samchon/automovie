import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { HandToolDrawDimension } from "../../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { IHandToolDrawParams } from "../../../internal/hand-tool-geometry/IHandToolDrawParams";
import { createForkArchetype } from "../../../internal/hand-tool-geometry/createForkArchetype";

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
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFork.Affordance,
    HandToolDrawDimension
  > {
    return createForkArchetype(params, seed);
  }

  /** Precision `grip` near the tines and axial `face` at their positive-Y tip. */
  export type Affordance = "face" | "grip";

  /** The dimensions a fork reads, as `AutoMovieArchetypeTool.Dimension` states them. */
  export type Dimension =
    | "blade"
    | "bladeWidth"
    | "tineLength"
    | "sheet"
    | "gripDiameter"
    | "gripLength"
    | "length"
    | "mass";

  export type IParams = Omit<Extract<IHandToolDrawParams, { kind: "fork" }>, "kind">;
}

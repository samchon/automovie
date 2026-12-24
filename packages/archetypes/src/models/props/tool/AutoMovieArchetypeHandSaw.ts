import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { HandToolDrawDimension } from "../../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { IHandToolDrawParams } from "../../../internal/hand-tool-geometry/IHandToolDrawParams";
import { createHandSawArchetype } from "../../../internal/hand-tool-geometry/createHandSawArchetype";

/** Constructs a hand saw with a heel grip and a full-length edge of teeth. */
export namespace AutoMovieArchetypeHandSaw {
  /**
   * Build a hand saw with its blade running along model `+Y`.
   *
   * The heel `grip` faces `+X`. Its handle axis lies across the line to the
   * teeth. The straight tooth ledge faces `+Z`. Two heel cheeks join the
   * transverse handle to the blade root.
   *
   * @param params Source location and measured inputs for this specimen.
   * @param seed Select omitted catalogue values where available.
   * @returns A model declaration with the working face and grip.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHandSaw.Affordance,
    HandToolDrawDimension
  > {
    return createHandSawArchetype(params, seed);
  }

  /** Power `grip` across the heel and positive-Z tooth ledge as `face`. */
  export type Affordance = "face" | "grip";

  /** The dimensions a saw reads, as `AutoMovieArchetypeTool.Dimension` states them. */
  export type Dimension =
    | "bladeWidth"
    | "blade"
    | "sheet"
    | "toothDepth"
    | "gripDiameter"
    | "gripLength"
    | "length"
    | "mass";

  export type IParams = Omit<Extract<IHandToolDrawParams, { kind: "saw" }>, "kind">;
}

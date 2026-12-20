import type { HandToolDrawDimension } from "../../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { IHandToolDrawParams } from "../../../internal/hand-tool-geometry/IHandToolDrawParams";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { createLadleArchetype } from "../../../internal/hand-tool-geometry/createLadleArchetype";

/** Constructs a steel ladle proxy with a pinch grip and a rounded bowl contact. */
export namespace AutoMovieArchetypeLadle {
  /**
   * Build a ladle with its handle from Y zero and its bowl toward `+Y`.
   *
   * The simple rounded bowl supplies a working `face` toward `+Z`. The
   * precision `grip` faces `-Z` near the bowl end of the shaft.
   *
   * @param params Source location and measured inputs for this specimen.
   * @param seed Select omitted catalogue values where available.
   * @returns A model declaration with the working face and grip.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLadle.Affordance,
    HandToolDrawDimension
  > {
    return createLadleArchetype(params, seed);
  }

  /** Precision handle `grip` and positive-Z bowl `face`. */
  export type Affordance = "face" | "grip";

  /**
   * Overall length along Y, bowl diameter and grip diameter in metres. Mass is
   * in kilograms.
   */
  export type Dimension = "bowl" | "gripDiameter" | "length" | "mass";

  export type IParams = Omit<Extract<IHandToolDrawParams, { kind: "ladle" }>, "kind">;
}

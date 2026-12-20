import type { HandToolDrawDimension } from "../../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { IHandToolDrawParams } from "../../../internal/hand-tool-geometry/IHandToolDrawParams";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { createSpoonArchetype } from "../../../internal/hand-tool-geometry/createSpoonArchetype";

/** Constructs a steel spoon with a precision grip and outward bowl contact. */
export namespace AutoMovieArchetypeSpoon {
  /**
   * Build a steel spoon from a cylindrical handle and a flat bowl proxy.
   *
   * The handle runs along `+Y` from its butt at the origin. The bowl's outer
   * rim marks the spoon's full length and its `face` points `+Z`.
   *
   * @param params Source location and measured inputs for this specimen.
   * @param seed Select omitted catalogue values where available.
   * @returns A model declaration with the working face and grip.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSpoon.Affordance,
    HandToolDrawDimension
  > {
    return createSpoonArchetype(params, seed);
  }

  /** Precision `grip` facing `-Z` and `face` on the bowl's `+Z` side. */
  export type Affordance = "face" | "grip";

  /** Overall Y length and handle diameter in metres. Mass is in kilograms. */
  export type Dimension = "bowl" | "gripDiameter" | "length" | "mass";

  export type IParams = Omit<Extract<IHandToolDrawParams, { kind: "spoon" }>, "kind">;
}

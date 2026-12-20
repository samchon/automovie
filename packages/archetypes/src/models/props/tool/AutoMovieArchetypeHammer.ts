import type { HandToolDrawDimension } from "../../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { IHandToolDrawParams } from "../../../internal/hand-tool-geometry/IHandToolDrawParams";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { createHammerArchetype } from "../../../internal/hand-tool-geometry/createHammerArchetype";

/** Constructs an upright hammer with a butt grip and transverse face. */
export namespace AutoMovieArchetypeHammer {
  /**
   * Build a hammer with its shaft along model `+Y`.
   *
   * The power `grip` is near the butt and faces `-Z`. The head's working face
   * lies at its positive-Z end.
   *
   * @param params Source location and measured inputs for this specimen.
   * @param seed Select omitted catalogue values where available.
   * @returns A model declaration with the working face and grip.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHammer.Affordance,
    HandToolDrawDimension
  > {
    return createHammerArchetype(params, seed);
  }

  /** Power `grip` near the shaft butt and positive-Z head `face`. */
  export type Affordance = "face" | "grip";

  /** Overall Y length and shaft grip diameter in metres. Mass is in kilograms. */
  export type Dimension = "headMass" | "gripDiameter" | "length" | "mass";

  export type IParams = Omit<Extract<IHandToolDrawParams, { kind: "hammer" }>, "kind">;
}

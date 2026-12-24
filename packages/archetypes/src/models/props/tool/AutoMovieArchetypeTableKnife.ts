import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { HandToolDrawDimension } from "../../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { IHandToolDrawParams } from "../../../internal/hand-tool-geometry/IHandToolDrawParams";
import { createTableKnifeArchetype } from "../../../internal/hand-tool-geometry/createTableKnifeArchetype";

/**
 * Constructs a table knife proxy with a precision grip and a food-side edge
 * contact.
 */
export namespace AutoMovieArchetypeTableKnife {
  /**
   * Build a table knife with its butt at the origin and blade toward `+Y`.
   *
   * @param params Source location and measured inputs for this specimen.
   * @param seed Select omitted catalogue values where available.
   * @returns A model declaration with the working face and grip.
   */
  export function create(
    params: AutoMovieArchetypeTableKnife.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTableKnife.Affordance,
    HandToolDrawDimension
  > {
    return createTableKnifeArchetype(params, seed);
  }

  /* The authorable settings, contacts and dimensions of {@link AutoMovieArchetypeTableKnife}. */
  /**
   * The precision handle `grip`, the middle `face` of the positive-Z edge and its
   * `tip`, where the straight edge ends and curves round to the back.
   */
  export type Affordance = "face" | "grip" | "tip";

  /**
   * Length and blade length follow Y. Blade width spans Z from spine to edge.
   * The handle diameter and blade measurements use metres and the model's mass
   * uses kilograms. A size the author states takes the place of the model's.
   */
  export type Dimension =
    | "blade"
    | "bladeWidth"
    | "bladeThickness"
    | "gripDiameter"
    | "gripLength"
    | "length"
    | "mass";

  export type IParams = Omit<Extract<IHandToolDrawParams, { kind: "knife" }>, "kind">;
}

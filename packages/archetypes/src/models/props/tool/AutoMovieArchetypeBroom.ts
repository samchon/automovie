import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { createBroomArchetype } from "../../../internal/hand-tool-geometry/createBroomArchetype";

/** Public operations for Auto Movie Archetype Broom. */
export namespace AutoMovieArchetypeBroom {
  /**
   * Broom with a low brushing head and a two-hand shaft.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBroom.Affordance,
    LongImplementDrawDimension
  > {
    return createBroomArchetype(params, seed);
  }

  /**
   * The affordance ids. The broom stands on its head with the shaft up `+Y`:
   *
   * - `face`: the bristles' underside at the model's origin, the working face
   *   that sweeps the floor. Its `+Y` points down, out of the bristles, and its
   *   `+X` along the measured head.
   * - `shaft`: the whole shaft above the 8 cm head, a bar both hands hold at
   *   places along it in a two-hand grip round the `shaftDiameter`. Its frame
   *   sits on the axis at the shaft's middle, with `+X` up the shaft and `+Y`
   *   toward `-Z`; any turn about it is the same grasp.
   * - `upperGrip`: the upper hand's place at 0.73 of the clear shaft above the
   *   head, a power grip round the `shaftDiameter`, facing as `shaft`.
   * - `lowerGrip`: the lower hand's place at 0.53 of the clear shaft above the
   *   head, a power grip round the `shaftDiameter`, facing as `shaft`.
   */
  export type Affordance = "face" | "shaft" | "upperGrip" | "lowerGrip";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "width" |  "length" | "mass" | "shaftDiameter";

  export type IParams = Omit<Extract<ILongImplementDrawParams, { kind: "broom" }>, "kind">;
}

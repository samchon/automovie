import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import { createForestAxeArchetype } from "../../../internal/hand-tool-geometry/createForestAxeArchetype";

/** Public operations for Auto Movie Archetype Forest Axe. */
export namespace AutoMovieArchetypeForestAxe {
  /**
   * Forest axe with a shaft hold and a head-face marker.
   *
   * @param params Measured poll inset and optional catalogue dimensions.
   * @param seed Draw omitted values inside the cited range.
   * @returns The declaration with its mass-sized handle and edge contacts.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeForestAxe.Affordance,
    LongImplementDrawDimension
  > {
    return createForestAxeArchetype(params, seed);
  }

  /**
   * The affordance ids. The axe stands on its head with the handle up `+Y` and
   * the blade toward `+Z`:
   *
   * - `point`: the lower end of the displayed model along the shaft axis.
   * - `grip`: the single-hand marker at the shaft midpoint.
   * - `face`, `edge`, `strike`: the edge at the head's `+Z` end, halfway up it,
   *   the working face that strikes. Its `+Y` points out along `+Z` and its
   *   `+X` up the edge, which is the head's height (`edge`) long.
   * - `shaft`: the handle above the head, a bar both hands hold in a two-hand
   *   grip, the lead hand sliding along it. Its frame sits on the axis at the
   *   handle's middle, with `+X` up the handle and `+Y` toward `-Z`; any turn
   *   about it is the same grasp.
   */
  export type Affordance = "face" | "shaft" | "grip" | "edge" | "strike" | "point";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  /** Distance the poll projects behind the back of the shaft, in metres. */
  export type IParams = Pick<
    Extract<ILongImplementDrawParams, { kind: "forestAxe" }>,
    | "location"
    | "id"
    | "length"
    | "edge"
    | "headLength"
    | "headThickness"
    | "bitThickness"
    | "headMass"
    | "handleDensity"
    | "mass"
  > & { pollInset: number };

  export type Dimension =
    | "pollInset"
    | "edge"
    | "headLength"
    | "headThickness"
    | "bitThickness"
    | "headMass"
    | "length"
    | "mass";
}

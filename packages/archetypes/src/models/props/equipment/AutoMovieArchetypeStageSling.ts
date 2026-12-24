import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import { createStageSlingArchetype } from "../../../internal/hand-tool-geometry/createStageSlingArchetype";

/** An inert hand sling after a measured one. */
export namespace AutoMovieArchetypeStageSling {
  /**
   * A sling hung folded from the hand, with a pouch on two taut cords. With the
   * `matter` of its cord it is limp: it swings from `grip`, and `release` and the
   * pouch go along with it.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    params: AutoMovieArchetypeStageSling.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageSling.Affordance,
    LongImplementDrawDimension
  > {
    return createStageSlingArchetype(params, seed);
  }

  /**
   * The affordance ids. The sling hangs folded from the hand at the top, both
   * cords running down to the pouch at the origin:
   *
   * - `grip`: the finger loop where the cords meet the hand, on `+X`, a handle a
   *   finger hooks through in a hook grip, of the specified opening; any turn about it is
   *   the same grasp.
   * - `release`: the release cord's knot beside the loop on `-X`, held between
   *   the thumb and the first finger in a lateral grip and let go to throw.
   * - `pouch`: the pouch's top at the origin, an unrotated socket with `+Y` up
   *   where the stone sits.
   */
  export type Affordance = "grip" | "pouch" | "release";

  /**
   * The dimensions, metres and `mass` in kilograms: the `length` of the whole
   * sling laid out, the cord's `shaftDiameter`, the pouch's two sizes, the
   * finger `loop`'s opening and the release `knot`'s diameter. The author's own
   * values take the place of the published specimen's.
   */
  export type Dimension =
    | "loop"
    | "knot"
    | "length"
    | "mass"
    | "pouchLength"
    | "pouchWidth"
    | "shaftDiameter";

  /** The scene id and the dimensions to fix. */

  export type IParams = Omit<Extract<ILongImplementDrawParams, { kind: "sling" }>, "kind">;
}

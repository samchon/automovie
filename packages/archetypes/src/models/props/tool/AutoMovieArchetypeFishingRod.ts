import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import { createFishingRodArchetype } from "../../../internal/hand-tool-geometry/createFishingRodArchetype";

/** Creates a Daiwa Ninja X spinning rod archetype standing on its butt. */
export namespace AutoMovieArchetypeFishingRod {
  /**
   * Fishing rod standing on its butt, with a lower grip and an axial tip. Its
   * blank bends between the grip and the tip.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    params: AutoMovieArchetypeFishingRod.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFishingRod.Affordance,
    LongImplementDrawDimension
  > {
    return createFishingRodArchetype(params, seed);
  }

  /* The contacts and dimensions of {@link AutoMovieArchetypeFishingRod}. */
  /** The fishing rod's scene id, shaft diameter and model. */

  /**
   * The affordance ids. The rod stands on its butt along `+Y`:
   *
   * - `grip`: the handle from the butt, `gripLength` long, that one hand holds in a
   *   power grip round the `shaftDiameter`. Its frame sits on the axis at the
   *   grip's middle, with `+X` up the rod and `+Y` toward `-Z`; any turn about
   *   it is the same grasp.
   * - `tip`: the rod's end at its `length`, an unrotated working surface whose
   *   `+Y` runs out along the rod, the point a cast swings. It moves with the
   *   last link of the bending blank.
   */
  export type Affordance = "grip" | "tip";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "length"
    | "mass"
    | "shaftDiameter"
    | "gripLength"
    | "blankDiameter";

  export type IParams = Omit<Extract<ILongImplementDrawParams, { kind: "fishingRod" }>, "kind">;
}

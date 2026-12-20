import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { createStageTrailHandspikeArchetype } from "../../../internal/hand-tool-geometry/createStageTrailHandspikeArchetype";

/** An inert trail handspike of a field carriage. */
export namespace AutoMovieArchetypeStageTrailHandspike {
  /**
   * A hickory lever with a conical foot.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    params: AutoMovieArchetypeStageTrailHandspike.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageTrailHandspike.Affordance,
    LongImplementDrawDimension
  > {
    return createStageTrailHandspikeArchetype(params, seed);
  }

  /**
   * The affordance ids. The handspike stands along `+Y` with its conical lower
   * end at the origin:
   *
   * - `face`: the lower end at the origin, the face set under a gun's trail to
   *   lever it, its `+Y` pointing down out of the end.
   * - `shaft`: the long taper above the 9.5 in cone, a bar both hands hold in a
   *   two-hand grip round its mean diameter, framed at its middle with `+X` up
   *   the lever and `+Y` toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "shaft";

  /** The overall `length` in metres and the `mass` in kilograms. */
  export type Dimension =  "length" | "mass";

  /** The scene id and the dimensions to fix. */

  export type IParams = Omit<Extract<ILongImplementDrawParams, { kind: "trailHandspike" }>, "kind">;
}

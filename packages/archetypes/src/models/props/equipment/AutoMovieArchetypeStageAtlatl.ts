import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import { createStageAtlatlArchetype } from "../../../internal/hand-tool-geometry/createStageAtlatlArchetype";

/** An inert atlatl after a measured Basketmaker thrower. */
export namespace AutoMovieArchetypeStageAtlatl {
  /**
   * A flat spear-thrower with a handle at its butt and a spur near its end.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    params: AutoMovieArchetypeStageAtlatl.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageAtlatl.Affordance,
    LongImplementDrawDimension
  > {
    return createStageAtlatlArchetype(params, seed);
  }

  /**
   * The affordance ids. The thrower lies along `+Y` from its butt at the
   * origin:
   *
   * - `grip`: the handle at the butt, the `gripSetback` from the butt, a handle
   *   one hand holds in a power grip across the shaft's `thickness`, framed at
   *   its middle with `+X` up the shaft and `+Y` toward `-Z`; the grasp exists
   *   at one turn only.
   * - `spur`: the point of the hook `spurSetback` short of the far end, `spurRise`
   *   above the shaft's `+Z` face, a socket that enters the dart's butt. Its
   *   `+Y` points back along the shaft toward the butt.
   */
  export type Affordance = "grip" | "spur";

  /**
   * The dimensions, metres and `mass` in kilograms: the overall `length`, the
   * shaft's `width` and `thickness`, the spur's setback from the far end and the
   * length of the handle from the butt. The author's own values take the place
   * of the published specimen's. `spurRise`, `spurLength` and `spurWidth` are
   * the spur's height over the face, its length along the shaft and its width.
   */
  export type Dimension =
    | "thickness"
    | "gripSetback"
    | "length"
    | "mass"
    | "spurSetback"
    | "spurRise"
    | "spurLength"
    | "spurWidth"
    | "width";

  /** The scene id and the dimensions to fix. */

  export type IParams = Omit<Extract<ILongImplementDrawParams, { kind: "atlatl" }>, "kind">;
}

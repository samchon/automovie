import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import { createShovelArchetype } from "../../../internal/hand-tool-geometry/createShovelArchetype";

/** Public operations for Auto Movie Archetype Shovel. */
export namespace AutoMovieArchetypeShovel {
  /**
   * Shovel resting on its blade edge with a two-hand shaft and top D grip.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeShovel.Affordance,
    LongImplementDrawDimension
  > {
    return createShovelArchetype(params, seed);
  }

  /**
   * The affordance ids. The shovel stands on its blade's edge with the shaft up
   * `+Y`:
   *
   * - `face`: the blade's lower edge at the model's origin, the working face that
   *   cuts into the ground. Its `+Y` points down and its `+X` along the blade's
   *   `width`. The blade is dished, its hollow toward `+Z`.
   * - `step`: the tread along the blade's top, a surface a foot presses, facing
   *   up.
   * - `shaft`: the shaft from the blade's top to the D grip's yoke, a bar
   *   both hands hold in a two-hand grip round the `shaftDiameter`. Its frame
   *   sits on the axis at the shaft's middle, with `+X` up the shaft and `+Y`
   *   toward `-Z`; any turn about it is the same grasp.
   * - `grip`: the D grip's cross bar at the top, its `crossbar` long along `X`, a
   *   handle one hand holds from above in a power grip, its fingers through the
   *   open yoke. Its frame is unrotated on the bar's axis, so `+X` runs along the
   *   bar.
   */
  export type Affordance = "face" | "step" | "grip" | "shaft";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "width"
    | "crossbar"
    | "length"
    | "mass"
    | "shaftDiameter"
    | "bladeHeight"
    | "gripHeight"
    | "sheet"
    | "dish"
    | "step";

  export type IParams = Omit<Extract<ILongImplementDrawParams, { kind: "shovel" }>, "kind">;
}

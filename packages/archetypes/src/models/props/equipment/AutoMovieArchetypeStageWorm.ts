import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import { createStageWormArchetype } from "../../../internal/hand-tool-geometry/createStageWormArchetype";

/** An inert worm of a 6-pdr field gun. */
export namespace AutoMovieArchetypeStageWorm {
  /**
   * An iron worm of two pointed branches with its socket on a staff.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    params: AutoMovieArchetypeStageWorm.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageWorm.Affordance,
    LongImplementDrawDimension
  > {
    return createStageWormArchetype(params, seed);
  }

  /**
   * The affordance ids. The worm stands along `+Y` with its iron coil at the
   * origin:
   *
   * - `face`: the origin between the two branches' points, the working end that
   *   draws a charge out of the bore, its `+Y` pointing down along the tool.
   * - `shaft`: the ash staff above the iron, a bar both hands hold in a
   *   two-hand grip round its `shaftDiameter`, framed at its middle with `+X` up the
   *   staff and `+Y` toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "shaft";

  /**
   * The overall `length`, the staff's `shaftDiameter` and the iron's sizes in
   * metres, and the whole `mass` and the iron's in kilograms.
   */
  export type Dimension =
    | "length"
    | "mass"
    | "shaftDiameter"
    | "ironLength"
    | "socketLength"
    | "socketDiameter"
    | "neckDiameter"
    | "coilDiameter"
    | "branchDiameter"
    | "ironMass";

  /** The scene id and the dimensions to fix. */

  export type IParams = Omit<Extract<ILongImplementDrawParams, { kind: "worm" }>, "kind">;
}

import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { createMopArchetype } from "../../../internal/hand-tool-geometry/createMopArchetype";

/** Public operations for Auto Movie Archetype Mop. */
export namespace AutoMovieArchetypeMop {
  /**
   * Mop with a wide pad and a two-hand shaft. The `upperGrip` and `lowerGrip`
   * handles on the clear shaft take the two hands of a floor stroke.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMop.Affordance,
    LongImplementDrawDimension
  > {
    return createMopArchetype(params, seed);
  }

  /**
   * The affordance ids. The mop stands on its pad with the shaft up `+Y`:
   *
   * - `face`: the pad's underside at the model's origin, the working face that
   *   wipes the floor. Its `+Y` points down and its `+X` along the measured
   *   pad.
   * - `shaft`: the whole shaft above the 3 cm pad, a bar both hands hold in a
   *   two-hand grip round the `shaftDiameter`, framed at its middle with `+X`
   *   up the shaft and `+Y` toward `-Z`.
   * - `upperGrip`, `lowerGrip`: the two hands' places on the shaft for a floor
   *   stroke, at `upperGripHeight` and `lowerGripHeight` above the floor. Each
   *   is a handle a hand holds in a power grip, with `+X` up the shaft and `+Y`
   *   toward `-Z`.
   *
   * Any turn about the shaft is the same grasp.
   */
  export type Affordance = "face" | "shaft" | "upperGrip" | "lowerGrip";

  /** The author's measurements, `mass` in kilograms and the rest in metres. */
  export type Dimension =
    | "width"
    | "length"
    | "mass"
    | "shaftDiameter"
    | "upperGripHeight"
    | "lowerGripHeight";

  export type IParams = Omit<Extract<ILongImplementDrawParams, { kind: "mop" }>, "kind">;
}

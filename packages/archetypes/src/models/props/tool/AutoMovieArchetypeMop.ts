import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import { createMopArchetype } from "../../../internal/hand-tool-geometry/createMopArchetype";

/** Declares a flat mop whose pad turns on its shaft. */
export namespace AutoMovieArchetypeMop {
  /**
   * Flat mop with a wide pad on a two-hand shaft. The pad turns on a cross, so it
   * stays flat while the shaft leans. The `upperGrip` and `lowerGrip` handles on
   * the clear shaft take the two hands of a floor stroke.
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
   * - `tilt`, `roll`: the hinges of the pad's cross, about `X` and about `Z`,
   *   each up to `swivel` degrees either way. `face` rides both.
   * - `shaft`: the whole shaft above the pad's cross, a bar both hands hold in a
   *   two-hand grip round the `shaftDiameter`, framed at its middle with `+X`
   *   up the shaft and `+Y` toward `-Z`.
   * - `upperGrip`, `lowerGrip`: the two hands' places on the shaft for a floor
   *   stroke, at `upperGripHeight` and `lowerGripHeight` above the floor. Each
   *   is a handle a hand holds in a power grip, with `+X` up the shaft and `+Y`
   *   toward `-Z`.
   *
   * Any turn about the shaft is the same grasp.
   */
  export type Affordance =
    | "face"
    | "tilt"
    | "roll"
    | "shaft"
    | "upperGrip"
    | "lowerGrip";

  /**
   * The author's measurements, `mass` in kilograms, `swivel` in degrees and the
   * rest in metres.
   */
  export type Dimension =
    | "width"
    | "length"
    | "mass"
    | "shaftDiameter"
    | "upperGripHeight"
    | "lowerGripHeight"
    | "headHeight"
    | "headDepth"
    | "swivel";

  export type IParams = Omit<Extract<ILongImplementDrawParams, { kind: "mop" }>, "kind">;
}

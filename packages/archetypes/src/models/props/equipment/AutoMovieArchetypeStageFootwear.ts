import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { STAGE_FOOTWEAR_KINDS } from "../../../internal/wearable-geometry/STAGE_FOOTWEAR_KINDS";
import { STAGE_FOOTWEAR_REFERENCE } from "../../../internal/wearable-geometry/STAGE_FOOTWEAR_REFERENCE";
import { createStageFootwearArchetype } from "../../../internal/wearable-geometry/createStageFootwearArchetype";

/** Public operations for Auto Movie Archetype Stage Footwear. */
export namespace AutoMovieArchetypeStageFootwear {
  /**
   * An open-footwear stage prop with a clear upper cavity.
   *
   * The model sits on its sole, with +Z toward the toe. It has an independent
   * rear pull grip, a grip on either side of the heel counter (`heelLeft` on
   * its +X side, `heelRight` on its -X side), a foot opening whose toe is
   * rounded over `toeDepth` and a heel seat inside the sole.
   *
   * @param params The form, the cavity's clear size and the mass.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageFootwear.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageFootwear.Affordance,
    AutoMovieArchetypeStageFootwear.Dimension
  > {
    return createStageFootwearArchetype(params, seed);
  }

  /** The fixed profile identifiers. */
  export const KINDS = STAGE_FOOTWEAR_KINDS;

  /** The selected coarse footwear form. */
  export type Kind = "shoe" | "sock";

  /**
   * The affordance ids. The footwear sits on its sole with the toe toward `+Z`:
   *
   * - `hold`: the pull loop behind the heel, `pullRise` above the upper, a handle
   *   `pullSpan` long a hand holds in a power grip round its `pullDiameter`, with `+X` along `X` and
   *   `+Y` pointing back along `-Z`; any turn about it is the same grasp.
   * - `heelLeft`, `heelRight`: the heel counter's rim on `+X` and `-X`,
   *   `heelSeat` ahead of the heel wall, handles a hand pinches in a precision grip across
   *   the wall to pull the footwear on or off. Each `+Y` points out from the
   *   foot and `+X` points down along the wall, orienting the fingers of the
   *   corresponding hand toward the heel.
   * - `opening`: the open top, an aperture framed at its toe end at the upper's
   *   rim with `+Y` pointing back toward the heel, the clear `width` across and
   *   the clear `length` long, through which the foot goes in.
   * - `wear`: the heel seat on top of the sole, `heelSeat` ahead of the heel wall, an
   *   unrotated socket where the wearer's heel rests.
   */
  export type Affordance =
    | "hold"
    | "heelLeft"
    | "heelRight"
    | "opening"
    | "wear";

  /** The cavity's length, width and height in metres, and the mass in kilograms. */
  export type Measure = "length" | "width" | "height" | "mass";

  /**
   * The measures every piece needs, and sizes in metres that have a value of
   * their own until the author states them:
   *
   * - `wall`, `soleThickness`: the upper's walls and the sole.
   * - `toeDepth`: how far before the toe the side walls begin to round in; a
   *   quarter of `width` when absent.
   * - `heelSeat`: the heel's place ahead of the heel wall.
   * - `pullRise`, `pullBack`: the pull's middle above the upper and behind the
   *   heel.
   * - `pullSpan`, `pullDiameter`, `stayDiameter`: the pull and its two stays.
   */
  export type Dimension =
    | Measure
    | "wall"
    | "soleThickness"
    | "toeDepth"
    | "heelSeat"
    | "pullRise"
    | "pullBack"
    | "pullSpan"
    | "pullDiameter"
    | "stayDiameter";

  /** The sizes each form has where its author says nothing, metres. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = STAGE_FOOTWEAR_REFERENCE;

  /** Where the footwear is declared, its form, its measures and an optional identity. */
  export interface IParams
    extends
      Record<Measure, number>,
      Partial<Record<Exclude<Dimension, Measure>, number>> {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** The shape rendered by the scene. */
    kind: Kind;

    /** A stable scene identity. */
    id?: string;
  }
}

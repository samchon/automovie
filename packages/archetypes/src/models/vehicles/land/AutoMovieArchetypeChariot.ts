import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createChariotArchetype } from "../../../internal/wheeled-carriages/createChariotArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A pair's chariot, after the six from the tomb of Tutankhamun. */
export namespace AutoMovieArchetypeChariot {
  /**
   * Two-wheeled standing chariot.
   *
   * The pole rises along `+Z` from the axle to the yoke at the horses' withers.
   * The crew stands on the floor behind a siding round its front.
   *
   * @param params The model's id, which read chariot, and any free dimension
   *   the author fixes.
   * @param seed Required when a catalogue choice or range remains open.
   * @returns A declaration with contact sites and, for drawn kinds, running gear.
   */
  export function create(
    params: AutoMovieArchetypeChariot.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeChariot.Affordance,
    AutoMovieArchetypeCart.Dimension
  > {
    return createChariotArchetype(params, seed);
  }

  /**
   * The chariot's dimensions, metres and the mass in kilograms, each as
   * `AutoMovieArchetypeCart.Dimension` documents it.
   */
  export type Dimension =
    | "floorDepth"
    | "floorWidth"
    | "mass"
    | "poleLength"
    | "railHeight"
    | "track"
    | "wheelDiameter"
    | "withersHeight"
    | "floorBoard"
    | "siding"
    | "railDiameter"
    | "poleDiameter"
    | AutoMovieArchetypeCart.WheelDimension;

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. A chariot has `coupling`, `floor`,
   * `rim`, `leftSpin` and `rightSpin`.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /** The model's id, its free dimensions and which chariot. */
  export interface IParams extends Pick<
    AutoMovieArchetypeCart.IParams,
    | "location"
    | "id"
    | "colors"
    | "spokes"
    | Dimension
  > {
    /**
     * Which read chariot, by Carter's object number, whose own sizes stay, or a
     * `specimen`, whose author states them all; drawn from the seed when absent.
     */
    model?:
      | "carter120"
      | "carter121"
      | "carter122"
      | "carter161"
      | "carter332"
      | "carter333"
      | "specimen";
  }
}

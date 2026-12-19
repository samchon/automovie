import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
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
   * @param seed Draws every choice and dimension left free; absent, the first
   *   model and the middle of each band.
   * @returns The model with its contact sites, or a finding for each refused
   *   value.
   */
  export function create(
    params: AutoMovieArchetypeChariot.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeChariot.Affordance,
    AutoMovieArchetypeChariot.Dimension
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
    | "withersHeight";

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. A chariot has `coupling`, `floor`,
   * `rim`, `leftSpin` and `rightSpin`.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /** The model's id, its free dimensions and which chariot. */
  export interface IParams extends Pick<
    AutoMovieArchetypeCart.IParams,
    | "id"
    | "wheelDiameter"
    | "track"
    | "floorWidth"
    | "floorDepth"
    | "railHeight"
    | "poleLength"
    | "withersHeight"
    | "mass"
  > {
    /**
     * Which read chariot, by Carter's object number; drawn from the seed when
     * absent.
     */
    model?:
      | "carter120"
      | "carter121"
      | "carter122"
      | "carter161"
      | "carter332"
      | "carter333";
  }
}

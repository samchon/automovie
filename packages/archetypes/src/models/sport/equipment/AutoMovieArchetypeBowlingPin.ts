import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createBowlingPin } from "../../../internal/ball-equipment/createBowlingPin";

/** Public ten-pin bowling-pin producer. */
export namespace AutoMovieArchetypeBowlingPin {
  /**
   * A ten-pin bowling pin standing at its own base origin, so ten independent
   * instances can move after a hit.
   *
   * `base` is the socket at the model's origin where the pin stands. `belly` is
   * the socket on its axis 4.5 in above the base, the height of its widest
   * section.
   *
   * @param params Optional pin id, distinct across the rack.
   * @param seed Seed for mass.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: ICreateParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<"base" | "belly", "mass"> {
    return createBowlingPin(params, seed);
  }

  /** The `params` argument of `create`. */
  export interface ICreateParams {
    /**
     * Scene object ID, distinct across the rack; the archetype's name when
     * absent.
     */
    id?: string;
  }
}

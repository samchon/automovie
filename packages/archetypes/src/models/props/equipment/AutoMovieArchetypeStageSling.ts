import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createStageSlingArchetype } from "../../../internal/hand-tool-geometry/createStageSlingArchetype";

/** An inert hand sling after a measured one. */
export namespace AutoMovieArchetypeStageSling {
  /**
   * A sling hung folded from the hand, with a pouch on two taut cords.
   *
   * @param params The optional scene id and any fixed dimension in metres or
   *   kilograms.
   * @param seed Draws the rest; absent, every band gives its midpoint.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params?: AutoMovieArchetypeStageSling.IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeStageSling.Affordance,
    AutoMovieArchetypeStageSling.Dimension
  > {
    return createStageSlingArchetype(params, seed);
  }

  /**
   * The affordance ids. The sling hangs folded from the hand at the top, both
   * cords running down to the pouch at the origin:
   *
   * - `grip`: the finger loop where the cords meet the hand, on `+X`, a handle a
   *   finger hooks through in a hook grip, 25 mm across; any turn about it is
   *   the same grasp.
   * - `release`: the release cord's knot beside the loop on `-X`, held between
   *   the thumb and the first finger in a lateral grip and let go to throw.
   * - `pouch`: the pouch's top at the origin, an unrotated socket with `+Y` up
   *   where the stone sits.
   */
  export type Affordance = "grip" | "pouch" | "release";

  /**
   * The dimensions, metres and `mass` in kilograms: the `length` of the whole
   * sling laid out, the cord's `shaftDiameter` and the pouch's two sizes.
   */
  export type Dimension =
    | "length"
    | "mass"
    | "pouchLength"
    | "pouchWidth"
    | "shaftDiameter";

  /** The scene id and the dimensions to fix. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene-unique model id. */
    id?: string;
  }
}

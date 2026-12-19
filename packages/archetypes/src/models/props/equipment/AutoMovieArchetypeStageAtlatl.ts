import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createStageAtlatlArchetype } from "../../../internal/hand-tool-geometry/createStageAtlatlArchetype";

/** An inert atlatl after a measured Basketmaker thrower. */
export namespace AutoMovieArchetypeStageAtlatl {
  /**
   * A flat spear-thrower with a handle at its butt and a spur near its end.
   *
   * @param params The optional scene id and any fixed dimension in metres or
   *   kilograms.
   * @param seed Draws the rest; absent, every band gives its midpoint.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params?: AutoMovieArchetypeStageAtlatl.IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeStageAtlatl.Affordance,
    AutoMovieArchetypeStageAtlatl.Dimension
  > {
    return createStageAtlatlArchetype(params, seed);
  }

  /**
   * The affordance ids. The thrower lies along `+Y` from its butt at the
   * origin:
   *
   * - `grip`: the handle at the butt, the `gripSetback` from the butt, a handle
   *   one hand holds in a power grip across the 12 mm shaft, framed at its
   *   middle with `+X` up the shaft and `+Y` toward `-Z`; the grasp exists at
   *   one turn only.
   * - `spur`: the hook the `spurSetback` short of the far end, on the shaft's
   *   `+Z` face, a socket whose groove takes the dart's butt. Its `+Y` points
   *   back along the shaft toward the butt.
   */
  export type Affordance = "grip" | "spur";

  /**
   * The dimensions, metres and `mass` in kilograms: the overall `length`, the
   * `width` at the spur end, the spur's setback from the far end and the length
   * of the handle from the butt.
   */
  export type Dimension =
    | "gripSetback"
    | "length"
    | "mass"
    | "spurSetback"
    | "width";

  /** The scene id and the dimensions to fix. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene-unique model id. */
    id?: string;
  }
}

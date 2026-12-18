import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createStageWormArchetype } from "../../../internal/hand-tool-geometry/createStageWormArchetype";

/** An inert worm of a 6-pdr field gun. */
export namespace AutoMovieArchetypeStageWorm {
  /**
   * An iron worm with its socket on a staff.
   *
   * @param params The optional scene id and any fixed dimension in metres or
   *   kilograms.
   * @param seed Draws the rest; absent, every band gives its midpoint.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params?: AutoMovieArchetypeStageWorm.IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeStageWorm.Affordance,
    AutoMovieArchetypeStageWorm.Dimension
  > {
    return createStageWormArchetype(params, seed);
  }

  /**
   * The affordance ids. The worm stands along `+Y` with its iron coil at the
   * origin:
   *
   * - `face`: the coil's point at the origin, the working end that draws a charge
   *   out of the bore, its `+Y` pointing down along the tool.
   * - `shaft`: the ash staff above the 9 in iron, a bar both hands hold in a
   *   two-hand grip round its 1.5 in, framed at its middle with `+X` up the
   *   staff and `+Y` toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "shaft";

  /**
   * The overall `length` and the staff's `shaftDiameter` in metres, and the
   * `mass` in kilograms.
   */
  export type Dimension = "length" | "mass" | "shaftDiameter";

  /** The scene id and the dimensions to fix. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene-unique model id. */
    id?: string;
  }
}

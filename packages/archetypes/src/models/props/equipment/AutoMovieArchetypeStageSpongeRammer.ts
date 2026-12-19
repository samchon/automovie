import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createStageSpongeRammerArchetype } from "../../../internal/hand-tool-geometry/createStageSpongeRammerArchetype";

/** An inert sponge and rammer of a 6-pdr field gun. */
export namespace AutoMovieArchetypeStageSpongeRammer {
  /**
   * A rammer head and a woollen sponge on the two ends of one staff.
   *
   * @param params The optional scene id and any fixed dimension in metres or
   *   kilograms.
   * @param seed Draws the rest; absent, every band gives its midpoint.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params?: AutoMovieArchetypeStageSpongeRammer.IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeStageSpongeRammer.Affordance,
    AutoMovieArchetypeStageSpongeRammer.Dimension
  > {
    return createStageSpongeRammerArchetype(params, seed);
  }

  /**
   * The affordance ids. The implement stands along `+Y` with the rammer head at
   * the origin and the sponge at the top:
   *
   * - `face`, `rammer`: the rammer head's end at the origin, the working face
   *   that drives a charge home, its `+Y` pointing down out of the head. Both
   *   ids name the same place.
   * - `tip`, `sponge`: the sponge's end at the implement's `length`, the face
   *   that swabs the bore, its `+Y` pointing up out of the end. Both ids name
   *   the same place.
   * - `shaft`: the ash staff between the two heads, a bar both hands hold in a
   *   two-hand grip round its 1.5 in, framed at its middle with `+X` up the
   *   staff and `+Y` toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "shaft" | "tip" | "rammer" | "sponge";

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

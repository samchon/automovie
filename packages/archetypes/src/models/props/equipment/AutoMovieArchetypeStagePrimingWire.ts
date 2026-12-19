import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createStagePrimingWireArchetype } from "../../../internal/hand-tool-geometry/createStagePrimingWireArchetype";

/** An inert priming wire of a field gun. */
export namespace AutoMovieArchetypeStagePrimingWire {
  /**
   * A straight wire with a ring to pinch and a point.
   *
   * @param params The optional scene id and any fixed dimension in metres or
   *   kilograms.
   * @param seed Draws the rest; absent, every band gives its midpoint.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params?: AutoMovieArchetypeStagePrimingWire.IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeStagePrimingWire.Affordance,
    AutoMovieArchetypeStagePrimingWire.Dimension
  > {
    return createStagePrimingWireArchetype(params, seed);
  }

  /**
   * The affordance ids. The wire stands along `+Y` with its ring at the bottom:
   *
   * - `grip`: the ring's centre, a handle a finger and thumb pinch in a precision
   *   grip across the wire, the ring's diameter long. Its `+Y` points along
   *   `+X` and its `+X` up; the grasp repeats after half a turn.
   * - `face`: the stem's point at the wire's `length`, an unrotated working
   *   surface whose `+Y` runs out along the stem, pushed through a vent to
   *   prick the cartridge.
   */
  export type Affordance = "face" | "grip";

  /** The overall `length` in metres and the `mass` in kilograms. */
  export type Dimension = "length" | "mass";

  /** The scene id and the dimensions to fix. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene-unique model id. */
    id?: string;
  }
}

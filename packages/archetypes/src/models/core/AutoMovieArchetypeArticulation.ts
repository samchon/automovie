import { AutoMovieGeometryAffordanceArticulation } from "@automovie/geometry";
import type { IAutoMovieAffordance } from "@automovie/interface";

/**
 * The affordance kinds an archetype's articulations have.
 *
 * Each kind moves about or along the specified axis of its own rest frame, as
 * `AutoMovieAffordanceKind` states: a `hinge`, `knob`, `crank` and `wheel` turn
 * about `+Y`, a `slider` runs along `+X`, a `button`, a `pedal` and a `trigger`
 * go in along `-Y`.
 */
export namespace AutoMovieArchetypeArticulation {
  /**
   * The kinds whose travel moves parts and carried affordances.
   *
   * @returns A fresh list of the kinds.
   */
  export function kinds(): IAutoMovieAffordance["kind"][] {
    return AutoMovieGeometryAffordanceArticulation.kinds();
  }
}

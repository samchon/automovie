import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeQuadrupedRestPlan } from "./AutoMovieArchetypeQuadrupedRestPlan";

import {
  planQuadrupedRestArchetype,
} from "../internal/quadruped-anatomy/quadrupedRestOperations";

/** Plans an authored standing, sternal-rest and rise cycle for a quadruped. */
export namespace AutoMovieArchetypeQuadrupedRest {
  /**
   * Plans a symmetric sternal-rest cycle at fixed foot footprints.
   *
   * Each terminal-bar cap keeps its source X/Z position and adjusts height for
   * sole clearance as it rotates. The trunk determines the resting height. The
   * declared carriers keep attached parts and contacts on their bones
   * throughout the cycle. Descent reverses the authored rise geometry.
   *
   * @param animal Source rest model. Sample poses use independent records.
   * @param params Floor, clock, distal settings, phase windows and carriers.
   * @returns A finite clip with belly-contact, rise and standing event times
   *   and independently evaluated samples.
   * @throws {RangeError} If clock or geometry admission fails, or if a
   *   requested sample misses a foot goal or penetrates the floor.
   */
  export function plan<Id extends string, Dimension extends string>(
    animal: AutoMovieArchetype<Id, Dimension>,
    params: AutoMovieArchetypeQuadrupedRestPlan.IParams,
  ): AutoMovieArchetypeQuadrupedRestPlan.IClip<Id, Dimension> {
    return planQuadrupedRestArchetype<Id, Dimension>(animal, params);
  }
}

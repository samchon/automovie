import type { IAutoMovieAffordanceArticulationInputFailure } from "./IAutoMovieAffordanceArticulationInputFailure";
import type { IAutoMovieAffordanceArticulationInputSuccess } from "./IAutoMovieAffordanceArticulationInputSuccess";

/**
 * Admission result for resolving an authored articulation input to its
 * independent coordinate.
 */
export namespace IAutoMovieAffordanceArticulation {
  /**
   * Fresh result of AffordanceArticulation.prepareInput, which follows an acyclic
   * articulation chain, checks each coordinate's range and inverts only
   * explicitly reversible couplings. Input maps/affordances are borrowed and
   * unchanged. Callers admitting an entire state must separately refuse
   * multiple inputs to the same independent degree.
   */
  export type IInput =
    | IAutoMovieAffordanceArticulationInputSuccess
    | IAutoMovieAffordanceArticulationInputFailure;
}

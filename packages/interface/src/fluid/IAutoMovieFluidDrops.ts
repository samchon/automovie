import type { IAutoMovieFluidDrop } from "./IAutoMovieFluidDrop";

/**
 * The decorative drops of a domain at one step, returned by sampleFluidDrops.
 *
 * Step and time are copied from the supplied state's snapped clock rather than
 * recalculated from a shot second. sampleFluidDrops rejects a mismatched domain
 * id; it does not independently validate every state field.
 */
export interface IAutoMovieFluidDrops {
  /** Absolute integer step index sampled. */
  step: number;

  /** Absolute domain-clock second sampled, `step * solver.fixedStepDuration`. */
  time: number;

  /**
   * Every living particle, grouped in domain.emitters order and in spawn-index order
   * within each. Extreme index arithmetic retains the emitter and particle types'
   * documented limits.
   */
  particles: IAutoMovieFluidDrop[];
}

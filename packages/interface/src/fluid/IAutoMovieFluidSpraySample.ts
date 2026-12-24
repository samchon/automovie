import type { IAutoMovieFluidSprayParticle } from "./IAutoMovieFluidSprayParticle";

/**
 * One decorative spray sample returned by sampleFluidSpray.
 *
 * Step and time are copied from the supplied state's snapped clock rather than
 * recalculated from a shot second. sampleFluidSpray rejects a mismatched domain
 * id; it does not independently validate every state field.
 */
export interface IAutoMovieFluidSpraySample {
  /** Absolute integer step index sampled. */
  step: number;

  /** Absolute domain-clock second sampled, `step * solver.fixedStepSeconds`. */
  time: number;

  /**
   * Every living particle, grouped in domain.sprays order and in spawn-index order
   * within each. Extreme index arithmetic retains the emitter and particle types'
   * documented limits.
   */
  particles: IAutoMovieFluidSprayParticle[];
}

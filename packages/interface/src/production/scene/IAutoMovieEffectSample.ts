import type { IAutoMovieEffectParticle } from "./IAutoMovieEffectParticle";

/**
 * One bounded deterministic effect sample.
 *
 * The Engine sampler uses the requested time to decide membership in the cue's
 * `[start, end)` window. The active state uses its fixed-step clock with a
 * separate opening sample for cues that start between steps. Inactive samples
 * have zero intensity and no particles.
 */
export interface IAutoMovieEffectSample {
  /**
   * State time in seconds. It ordinarily uses the fixed-step clock, with the
   * active state's first and last instants bounded by the cue.
   */
  time: number;

  /** Whether the requested time falls inside the cue's `[start, end)` window. */
  active: boolean;

  /**
   * Cue intensity interpolated linearly from the cue's `from` to `to` across
   * its window; 0 when inactive.
   */
  intensity: number;

  /**
   * Live particles in spawn order, keeping only spawns whose index is a
   * multiple of four when the camera is beyond the recipe's LOD distance, and
   * holding at most `budget.maxParticles`; empty when inactive.
   *
   * @todo The kept multiple is fixed at four. Once the effect sampler thins by
   *   the projected size of the particles, the recipe's declared size decides
   *   the kept share.
   */
  particles: IAutoMovieEffectParticle[];

  /**
   * Live particles that a limit left out. Absent, the producer did not count them.
   *
   * @todo Every producer has to count them, and then the field is required. A film
   *   whose smoke is thinned by its budget must be able to say so.
   */
  omitted?: IAutoMovieEffectSample.IOmitted;
}
export namespace IAutoMovieEffectSample {
  /** Numbers of particles that were left out, by reason. */
  export interface IOmitted {
    /** Left out because the camera is far away. */
    distance: number;

    /** Left out because the greatest number was reached. */
    budget: number;
  }
}

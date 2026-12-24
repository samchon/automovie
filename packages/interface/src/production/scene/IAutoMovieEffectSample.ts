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
   * Live particles in spawn order, at most `budget.maxParticles`. Where the
   * camera is beyond `budget.lodDistance`, only spawns whose index is a multiple
   * of `budget.lodStride` are kept. Empty when inactive.
   */
  particles: IAutoMovieEffectParticle[];

  /**
   * Live particles that `budget.lodStride` or `budget.maxParticles` left out, so
   * that a thinned stream can be told.
   */
  omitted: IAutoMovieEffectSample.IOmitted;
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

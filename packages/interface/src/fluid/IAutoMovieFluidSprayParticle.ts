import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * One decorative spray particle returned by sampleFluidSpray at the sampled
 * step.
 *
 * `buildFluidSpray` draws each particle as a sphere at its position, with its
 * size as the diameter. A supplied shader can read ageRatio from the instanced
 * attribute `aAge`; the default material does not.
 */
export interface IAutoMovieFluidSprayParticle {
  /** Id of the emitter that spawned it. */
  spray: string;

  /**
   * Zero-based spawn identity within the emitter, with launch time index / rate
   * in domain-clock seconds. Extreme time/rate products must remain
   * representable for distinct integer identities.
   */
  index: number;

  /** World position in metres at the sampled step, on its ballistic arc. */
  position: IAutoMovieVector3;

  /** World diameter in metres, copied from the emitter. */
  size: number;

  /**
   * Age divided by lifetime; the live-window rule targets [0, 1), without
   * independently clamping or validating the resulting ratio.
   */
  ageRatio: number;
}

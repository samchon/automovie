import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * One decorative spray emitter outside the conserved depth field.
 *
 * Seed and spawn index determine launch jitter; the supplied state and time
 * determine live positions and population. A sample holds every living particle,
 * at most rate times lifetime rounded up, and retains no earlier result.
 *
 * Particle i launches at i / rate domain-clock seconds and follows a ballistic
 * arc under solver.gravity. Every live particle uses the nozzle height from the
 * currently supplied cell free surface, rather than retained launch-time water
 * history. Particles collide with neither bed, walls nor solid cells;
 * validation requires a nonsolid in-grid emitter cell and a nonblank id unique
 * among the domain's sprays.
 */
export interface IAutoMovieFluidSpray {
  /** Stable emitter identity within the domain. */
  id: string;

  /** Cell column the emitter sits in; `0 <= column < grid.columns`. */
  column: number;

  /** Cell row the emitter sits in; `0 <= row < grid.rows`. */
  row: number;

  /**
   * Particles spawned per second; finite and strictly positive.
   *
   * @exclusiveMinimum 0
   */
  rate: number;

  /**
   * Particle lifetime in seconds; finite and strictly positive.
   *
   * @exclusiveMinimum 0
   */
  lifetime: number;

  /** Launch speed in m/s along {@link direction}; finite and `>= 0`. */
  speed: number;

  /** Launch direction; finite, not the zero vector, and need not be unit. */
  direction: IAutoMovieVector3;

  /**
   * Symmetric per-axis jitter amplitude in [0, 1], added to the normalized
   * launch direction before another normalization. Zero removes jitter;
   * derived-direction degeneracies are not independently admitted.
   *
   * @minimum 0
   * @maximum 1
   */
  spread: number;

  /**
   * World billboard size of one particle in metres; finite and positive.
   *
   * @exclusiveMinimum 0
   */
  size: number;

  /**
   * Deterministic seed; any safe integer.
   *
   * @type int64
   * @minimum -9007199254740991
   * @maximum 9007199254740991
   */
  seed: number;
}

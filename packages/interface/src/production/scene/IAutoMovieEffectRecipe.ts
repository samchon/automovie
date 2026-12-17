import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * Seeded environmental billboard emitter with explicit transport and
 * live-instance budgets. Fog, smoke and dust share the same bounded stream
 * representation.
 */
export interface IAutoMovieEffectRecipe {
  /** Stable recipe id. */
  id: string;

  /** Supported primitive effect family. */
  kind: "fog" | "smoke" | "dust" | "spray";

  /**
   * Explicit nonnegative safe-integer deterministic seed.
   *
   * @minimum 0
   * @maximum 9007199254740991
   * @multipleOf 1
   */
  seed: number;

  /** Bounded deterministic emission. */
  emission: IAutoMovieEffectRecipe.IEmission;

  /** Bounded billboard appearance. */
  particle: IAutoMovieEffectRecipe.IParticle;

  /** Bounded deterministic transport. */
  motion: IAutoMovieEffectRecipe.IMotion;

  /** Hard runtime and LOD budgets. */
  budget: IAutoMovieEffectRecipe.IBudget;

  /** Only supported transparency law. */
  blend: "alpha";
}

/** Named shapes of `IAutoMovieEffectRecipe`. */
export namespace IAutoMovieEffectRecipe {
  /** The `emission` of `IAutoMovieEffectRecipe`. */
  export interface IEmission {
    /**
     * Finite particles per second, within `[0, 1024]`.
     *
     * @minimum 0
     * @maximum 1024
     */
    rate: number;

    /**
     * Integer particles emitted at cue start, within `[0, 4096]`.
     *
     * @minimum 0
     * @maximum 4096
     * @multipleOf 1
     */
    burst: number;

    /**
     * Emitting duration in seconds, starting at one 240 Hz tick.
     *
     * @minimum 0.004166666666666667
     * @maximum 60
     */
    duration: number;
  }

  /** The `lifetime` of `particle` of `IAutoMovieEffectRecipe`. */
  export interface IParticleLifetime {
    /**
     * Shortest sampled lifetime in seconds.
     *
     * @minimum 0.004166666666666667
     * @maximum 30
     */
    min: number;

    /**
     * Longest sampled lifetime in seconds, at least `min`.
     *
     * @minimum 0.004166666666666667
     * @maximum 30
     */
    max: number;
  }

  /** The `size` of `particle` of `IAutoMovieEffectRecipe`. */
  export interface IParticleSize {
    /**
     * Smallest sampled billboard extent in world metres.
     *
     * @minimum 0.01
     * @maximum 20
     */
    min: number;

    /**
     * Largest sampled billboard extent in world metres, at least `min`.
     *
     * @minimum 0.01
     * @maximum 20
     */
    max: number;

    /**
     * Final airborne billboard extent in metres, from max through 20. The
     * extent grows linearly from its seeded initial size over the particle
     * lifetime, or stops growing on landing. Omit for fixed size.
     *
     * @minimum 0.01
     * @maximum 20
     */
    end?: number;
  }

  /** The `opacity` of `particle` of `IAutoMovieEffectRecipe`. */
  export interface IParticleOpacity {
    /**
     * Lower unitless sampled alpha, within [0, 1].
     *
     * @minimum 0
     * @maximum 1
     */
    min: number;

    /**
     * Upper unitless sampled alpha, at least `min`.
     *
     * @minimum 0
     * @maximum 1
     */
    max: number;
    /**
     * Alpha over a live particle's lifetime; defaults to the original sine
     * envelope.
     */
    envelope?: "sine" | "constant";
  }

  /** The `ballistic` of `motion` of `IAutoMovieEffectRecipe`. */
  export interface IMotionBallistic {
    /**
     * Nonnegative downward acceleration, m/s².
     *
     * @minimum 0
     */
    gravity: number;
    /** Horizontal landing plane, world metres. */
    floor: number;
    /**
     * Keep particles which land before their lifetime expires as floor-facing
     * stains through the cue end.
     */
    retainStains: boolean;
    /**
     * Independent world-axis initial velocity half-ranges, m/s, each 0..50;
     * omission adds no spread.
     */
    velocitySpread?: IAutoMovieVector3;
    /**
     * Landed billboard size multiplier, (0,16]; omission retains its airborne
     * size.
     *
     * @exclusiveMinimum 0
     * @maximum 16
     */
    stainSizeMultiplier?: number;
  }

  /** The `budget` of `IAutoMovieEffectRecipe`. */
  export interface IBudget {
    /**
     * Integer maximum live billboard instances, within `[1, 4096]`.
     *
     * @minimum 1
     * @maximum 4096
     * @multipleOf 1
     */
    maxParticles: number;

    /**
     * Finite thinning distance in metres, within `[0.1, 2000]`.
     *
     * @minimum 0.1
     * @maximum 2000
     */
    lodDistance: number;
  }

  /** The `particle` of `IAutoMovieEffectRecipe`. */
  export interface IParticle {
    /** Ordered inclusive lifetime endpoints in seconds, within `[1 / 240, 30]`. */
    lifetime: IAutoMovieEffectRecipe.IParticleLifetime;

    /**
     * Ordered inclusive initial world-size endpoints in metres, within `[0.01,
     * 20]`.
     */
    size: IAutoMovieEffectRecipe.IParticleSize;

    /**
     * Exact opaque hexadecimal RGB color.
     *
     * @pattern ^#[0-9A-Fa-f]{6}$
     */
    color: string;

    /** Inclusive alpha range from zero through one. */
    opacity: IAutoMovieEffectRecipe.IParticleOpacity;
  }

  /** The `motion` of `IAutoMovieEffectRecipe`. */
  export interface IMotion {
    /**
     * Finite world velocity components in metres per second, each within `[-50,
     * 50]`.
     */
    wind: IAutoMovieVector3;

    /**
     * Finite additional upward metres per second, within `[-50, 50]`.
     *
     * @minimum -50
     * @maximum 50
     */
    rise: number;

    /**
     * Finite maximum lateral velocity deviation in metres per second, within
     * `[0, 50]`.
     *
     * @minimum 0
     * @maximum 50
     */
    turbulence: number;

    /** Optional ballistic transport; omission preserves the original v1 stream. */
    ballistic?: IAutoMovieEffectRecipe.IMotionBallistic;
  }
}

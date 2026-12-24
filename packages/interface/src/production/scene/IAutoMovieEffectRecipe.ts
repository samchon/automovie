import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * Seeded environmental billboard emitter with explicit transport and a
 * declared live-instance budget. Every medium of particles uses this one
 * representation.
 */
export interface IAutoMovieEffectRecipe {
  /** Stable recipe id. */
  id: string;

  /**
   * What the particles are, in the author's words, such as `volcanic ash`. It
   * selects nothing: the fields below state the whole stream.
   */
  kind: string;

  /**
   * Explicit nonnegative safe-integer deterministic seed.
   *
   * @minimum 0
   * @maximum 9007199254740991
   * @multipleOf 1
   */
  seed: number;

  /** Deterministic emission. */
  emission: IAutoMovieEffectRecipe.IEmission;

  /** Billboard appearance. */
  particle: IAutoMovieEffectRecipe.IParticle;

  /** Deterministic transport. */
  motion: IAutoMovieEffectRecipe.IMotion;

  /** Live-instance and thinning budgets the production states. */
  budget: IAutoMovieEffectRecipe.IBudget;

  /** Only supported transparency law. */
  blend: "alpha";
}

/** Named shapes of `IAutoMovieEffectRecipe`. */
export namespace IAutoMovieEffectRecipe {
  /** The `emission` of `IAutoMovieEffectRecipe`. */
  export interface IEmission {
    /**
     * Finite particles per second; `budget.maxParticles` bounds how many live.
     *
     * @minimum 0
     */
    rate: number;

    /**
     * Integer particles emitted at cue start.
     *
     * @minimum 0
     * @multipleOf 1
     */
    burst: number;

    /**
     * Emitting duration in seconds, starting at one 240 Hz tick.
     *
     * @minimum 0.004166666666666667
     */
    duration: number;
  }

  /** The `lifetime` of `particle` of `IAutoMovieEffectRecipe`. */
  export interface IParticleLifetime {
    /**
     * Shortest sampled lifetime in seconds.
     *
     * @minimum 0.004166666666666667
     */
    min: number;

    /**
     * Longest sampled lifetime in seconds, at least `min`.
     *
     * @minimum 0.004166666666666667
     */
    max: number;
  }

  /** The `size` of `particle` of `IAutoMovieEffectRecipe`. */
  export interface IParticleSize {
    /**
     * Smallest sampled billboard extent in world metres.
     *
     * @exclusiveMinimum 0
     */
    min: number;

    /**
     * Largest sampled billboard extent in world metres, at least `min`.
     *
     * @exclusiveMinimum 0
     */
    max: number;

    /**
     * Final airborne billboard extent in metres, at least `max`. The extent
     * grows linearly from its seeded initial size over the particle lifetime,
     * or stops growing on landing. Omit for fixed size.
     *
     * @exclusiveMinimum 0
     * @todo The effect admission refuses an extent above 20 m. Once it checks
     *   only the order of the extents and the production's budget, any extent
     *   is admitted.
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
     * Alpha over a live particle's lifetime: `sine` rises from zero and
     * returns to it, `constant` holds. Omitted is `sine`.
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
     * Independent nonnegative world-axis initial velocity half-ranges, m/s;
     * omission adds no spread.
     *
     * @todo The effect admission refuses a half-range above 50 m/s. Once it
     *   checks only the sign, any speed is admitted.
     */
    velocitySpread?: IAutoMovieVector3;
    /**
     * Positive landed billboard size multiplier; omission retains its airborne
     * size.
     *
     * @exclusiveMinimum 0
     * @todo The effect admission refuses a multiplier above 16. Once it checks
     *   only the sign, any stain size is admitted.
     */
    stainSizeMultiplier?: number;
  }

  /** The `budget` of `IAutoMovieEffectRecipe`. */
  export interface IBudget {
    /**
     * Integer maximum live billboard instances, stated by the production from
     * the memory and time it grants the effect.
     *
     * @minimum 1
     * @multipleOf 1
     */
    maxParticles: number;

    /**
     * Distance from the camera in metres beyond which the stream is thinned.
     *
     * @exclusiveMinimum 0
     * @todo Beyond this distance the sampler keeps one spawn in four. Once it
     *   chooses the kept share from a declared smallest projected size and the
     *   output's height, that size replaces this distance.
     */
    lodDistance: number;
  }

  /** One step of the `profile` of a particle. */
  export interface IParticleCover {
    /**
     * Distance from the centre in shares of the particle's extent. The rim of
     * the billboard lies at 0.5.
     *
     * @minimum 0
     * @maximum 0.5
     */
    radius: number;

    /**
     * Share of the particle's alpha at that distance.
     *
     * @minimum 0
     * @maximum 1
     */
    cover: number;
  }

  /** The `particle` of `IAutoMovieEffectRecipe`. */
  export interface IParticle {
    /** Ordered inclusive lifetime endpoints in seconds, from one 240 Hz tick. */
    lifetime: IAutoMovieEffectRecipe.IParticleLifetime;

    /** Ordered inclusive initial world-size endpoints in metres. */
    size: IAutoMovieEffectRecipe.IParticleSize;

    /**
     * Exact opaque hexadecimal RGB color.
     *
     * @pattern ^#[0-9A-Fa-f]{6}$
     */
    color: string;

    /** Inclusive alpha range from zero through one. */
    opacity: IAutoMovieEffectRecipe.IParticleOpacity;

    /**
     * Cover of a particle from its centre to its rim, in rising radii: a drop
     * with a hard rim is one step, a ring starts at zero. Cover holds inside the
     * first radius, runs smoothly from one step to the next and is zero outside
     * the last. Omitted is full cover to 0.28, fading out at 0.5.
     *
     * @minItems 1
     */
    profile?: readonly IAutoMovieEffectRecipe.IParticleCover[];
  }

  /** The `motion` of `IAutoMovieEffectRecipe`. */
  export interface IMotion {
    /** Finite world velocity components in metres per second. */
    wind: IAutoMovieVector3;

    /** Finite additional upward metres per second; negative sinks. */
    rise: number;

    /**
     * Finite maximum lateral velocity deviation in metres per second.
     *
     * @minimum 0
     */
    turbulence: number;

    /** Gravity, landing and stains; omitted, particles neither fall nor land. */
    ballistic?: IAutoMovieEffectRecipe.IMotionBallistic;
  }
}

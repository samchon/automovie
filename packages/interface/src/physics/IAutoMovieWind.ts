import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * A wind: a mean flow and seeded gusts carried along it.
 *
 * @todo Waits for the engine to apply one velocity field of air to rigid
 *   bodies, cloth and particles. Then that one field replaces this type.
 */
export interface IAutoMovieWind {
  /** The mean velocity, world metres per second, the way it blows. */
  mean: IAutoMovieVector3;

  /** The gusts; none when absent. */
  gusts?: IAutoMovieWind.IGusts;

  /** How the mean grows with height; uniform when absent. */
  shear?: IAutoMovieWind.IShear;
}

/** The parts of {@link IAutoMovieWind}. */
export namespace IAutoMovieWind {
  /** Seeded gusts. */
  export interface IGusts {
    /**
     * The gusts' standard deviation over the mean speed, not negative.
     *
     * @minimum 0
     */
    intensity: number;

    /**
     * The gusts' length along the wind, metres, positive.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /** The seed; equal seeds give equal gusts. */
    seed: string;
  }

  /** A power-law growth with height, `(y / height)^exponent`. */
  export interface IShear {
    /**
     * The height the mean is stated at, metres above world 0, positive.
     *
     * @exclusiveMinimum 0
     */
    height: number;

    /** The exponent; about 0.14 over open ground. */
    exponent: number;
  }
}

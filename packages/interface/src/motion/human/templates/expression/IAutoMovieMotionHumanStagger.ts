import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionTarget } from "../../../target/IAutoMovieMotionTarget";

/**
 * Catch a push with up to four recovery steps.
 *
 * Preparation reads the push source at entry. It tries the fewest reachable
 * steps first using the extrapolated centre of mass (Hof 2008) and can choose
 * crossover steps for lateral recovery. It then closes the stance and returns
 * to the entry balance point.
 *
 * A one-foot entry or a push outside the capture limit is refused. The
 * refusal reports the fastest push the performer can catch. Manner tempo
 * scales the final righting, while recovery timing follows the push.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanStagger {
  /** Parameters. */
  export interface IParams {
    /**
     * Where the blow comes from: the body is pushed away from it; a place ahead
     * of the performer when absent.
     */
    target?: IAutoMovieMotionTarget;

    /**
     * The centre of mass's speed after the blow, m/s. Up to four recovery steps
     * catch it (each about 0.18 to 0.24 s, 0.38 to 0.59 stature long); a faster
     * push is refused as a fall, naming the fastest push the body catches, and
     * a fall is a `knockdown`. The step count and times are the body's dynamics
     * and follow this speed alone.
     */
    speed: number;

    /**
     * How it is performed: the tempo scales the trunk's righting after the last
     * step.
     */
    manner?: IAutoMovieMotionManner;
  }
}

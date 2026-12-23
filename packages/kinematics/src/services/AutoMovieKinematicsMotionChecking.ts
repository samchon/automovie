import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type { IAutoMovieStagedMotion, IAutoMovieStagingResult } from "@automovie/interface";

/** Tell whether a written motion is whole. */
export namespace AutoMovieKinematicsMotionChecking {
  /** What is asked. */
  export interface IProps {
    /** The motion. */
    readonly motion: IAutoMovieStagedMotion;
  }

  /**
   * Test the form of a motion before anything reads its numbers.
   *
   * It accepts a motion whose numbers all point at something that exists, whose
   * curves have as many coefficients as their pieces need, whose times rise, whose
   * bodies are placed over all the time in which they exist, and whose holders
   * stand before what they hold. It answers with the same motion, so a reader needs
   * no test of its own afterwards.
   *
   * It says nothing about what the motion shows. Everything that is wrong is
   * refused as \`damaged\` with its place in the motion. Whoever plays, stores or
   * loads a motion asks here. The cost grows with the size of the motion.
   */
  export function check(props: IProps): IAutoMovieStagingResult<IAutoMovieStagedMotion> {
    // @todo Walk the motion once and test every number that points at another part
    // and every length that follows from another one. A cut file is then found
    // before a player reads outside its curves.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsMotionChecking.check", props);
  }
}

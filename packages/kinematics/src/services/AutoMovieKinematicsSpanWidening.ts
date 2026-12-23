import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedViolation,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Give a correction that was not enough more room. */
export namespace AutoMovieKinematicsSpanWidening {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** What reads what. */
    readonly reads: IAutoMovieResolvedReads;

    /** The span that was solved. */
    readonly span: IAutoMovieResolvedSpan;

    /** What held the solve back: limits that were reached and statements that lost. */
    readonly against: readonly IAutoMovieStagingOpponent[];

    /** What the movement with this correction still does not meet. */
    readonly violations: readonly IAutoMovieResolvedViolation[];
  }

  /** The next try. */
  export interface IWidened {
    /** The wider or finer span, or \`null\` when nothing is left to open. */
    readonly span: IAutoMovieResolvedSpan | null;
  }

  /**
   * Choose the next larger set of unknowns, seconds or time for a span.
   *
   * What is missing decides which of them grows. A miss between two solved seconds
   * adds a second there. A miss at a solved one adds the freedoms that can help
   * what held it back, from the chain at hand to its carrier, to the bodies that
   * hold each other and at last to everything that the statements let move. A limit
   * of speed adds time.
   *
   * Each answer holds what the span had, so the tries end. After the last one the
   * miss belongs to the report, and nothing is repeated for it.
   *
   * It is a question of joints and counts alone. The cost grows with the unknowns.
   */
  export function widen(props: IProps): IAutoMovieStagingResult<IWidened> {
    // @todo Read what held the solve back and open the next freedoms, seconds or
    // time that can serve it. A whole body is then only solved when a part of it
    // was shown not to be enough.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsSpanWidening.widen", props);
  }
}

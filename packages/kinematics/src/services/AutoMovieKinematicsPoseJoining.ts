import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Join solved poses to curves. */
export namespace AutoMovieKinematicsPoseJoining {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /**
     * Curves on which the result lies as a correction, or `null` when the result
     * is the whole motion.
     */
    readonly base: readonly IAutoMovieResolvedPieces[] | null;

    /** The roots and coordinates that get curves. */
    readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];

    /**
     * The relation in whose frame each body's root is curved, by body: its
     * number, or -1 for the world. A held body so keeps its place between knots.
     */
    readonly holders: Int32Array;

    /**
     * The solved poses in rising order of time, with their rates.
     *
     * @minItems 1
     */
    readonly knots: readonly IKnot[];

    /** What the curves do at their first and at their last second. */
    readonly ends: readonly [first: IEnd, last: IEnd];
  }

  /** A solved second. */
  export interface IKnot {
    /** The second. */
    readonly second: number;

    /** The pose before it, or `null` when it is that of `after`. */
    readonly before: IAutoMovieResolvedPose | null;

    /** The pose from this second on. */
    readonly after: IAutoMovieResolvedPose;
  }

  /**
   * One end of the curves.
   *
   * With `nothing` a correction grows out of the base with no value and no rate
   * at `second`, which lies outside the knots. With `kept` it ends at the knot
   * with the value and rate that this has.
   */
  export type IEnd = INothing | IKept;

  /** A correction grows out of the base. */
  export interface INothing {
    /** The variant. */
    readonly type: "nothing";

    /** The second at which it is nothing. */
    readonly second: number;
  }

  /** The curves end at the knot. */
  export interface IKept {
    /** The variant. */
    readonly type: "kept";
  }

  /**
   * Make one cubic piece between each two knots, with the values and rates that
   * the knots have.
   *
   * A pose whose `before` differs in its rates leaves a bend there. One whose
   * `before` differs in place is refused, unless its holder changes. Attitudes
   * stay on one side, so none flips. A correction is the difference from the
   * base in every number, so that their sum is again one cubic for each piece.
   *
   * Two knots at one second are refused. How near two of them may be was decided when
   * the time was cut into phases, so no tolerance is compared here.
   *
   * It chooses no knot and tests nothing between them. Whether the curves are
   * near enough is told by the search for what does not hold, which bounds the
   * joined motion between the knots. So the fewest poses are solved, and each is
   * a record of its own.
   *
   * The cost is one step for each knot and unknown.
   */
  export function join(props: IProps): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
    // @todo Fit one cubic piece to the values and rates of each two knots, state
    // roots in the frame of their holder and take the base away. Playback reads
    // these curves in place of solves.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsPoseJoining.join", props);
  }
}

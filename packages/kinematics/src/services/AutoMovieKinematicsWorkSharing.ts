import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedViolation,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { carrySolution } from "../internal/least-work/carrySolution";
import { shareSpans } from "../internal/least-work/shareSpans";

/** Solve once what is the same several times. */
export namespace AutoMovieKinematicsWorkSharing {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /** What reads what. */
    readonly reads: IAutoMovieResolvedReads;

    /** The violations that the spans name by number. */
    readonly violations: readonly IAutoMovieResolvedViolation[];

    /** The spans that are to be solved. */
    readonly spans: readonly IAutoMovieResolvedSpan[];

    /** The movement that they correct, without any of their corrections. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];
  }

  /** Where the answer of a span comes from, in the order of the spans. */
  export type ISource = IOwn | ICopy;

  /** It has to be solved. */
  export interface IOwn {
    /** The variant. */
    readonly type: "own";
  }

  /** The answer of another span is taken over. */
  export interface ICopy {
    /** The variant. */
    readonly type: "copy";

    /** Number of a span that has to be solved. */
    readonly span: number;

    /** Seconds from the begin of that span to the begin of this one. */
    readonly later: number;

    /** How many times as long as that span this one lasts. */
    readonly pace: number;

    /** Whether space is turned over first, so that x of the world becomes its opposite. */
    readonly reflected: boolean;

    /** Motion of space from that span to this one, after it was turned over. */
    readonly by: IAutoMovieRigidTransform;

    /** Each body that is read there, with the one that stands in its place here. */
    readonly bodies: readonly IImage[];
  }

  /** One body and the one that does the same. */
  export interface IImage {
    /** Number of the body in the shared span. */
    readonly of: number;

    /** Number of the body here. It is the same one for another pass or another side. */
    readonly body: number;

    /** Number of the symmetry of its rig that leads from there to here, or -1 for none. */
    readonly symmetry: number;

    /** Numbers of the coordinates that are read there. */
    readonly from: Int32Array;

    /** The coordinate here for each of `from`. */
    readonly to: Int32Array;
  }

  /** What is needed to take an answer over. */
  export interface ICarryProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The spans, as they were given to `share`. */
    readonly spans: readonly IAutoMovieResolvedSpan[];

    /** The movement that they correct. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** Number of the span that takes the answer. */
    readonly span: number;

    /** What `share` found for it. */
    readonly copy: ICopy;

    /** The corrections that were found for the span that the copy names. */
    readonly corrections: readonly IAutoMovieResolvedPieces[];
  }

  /**
   * Find spans whose answers follow from one another.
   *
   * Two spans are the same when everything that their statements read is the same
   * after a shift in time, a motion of space that keeps the weight's direction
   * and a symmetry of the rigs. Passes of a cycle on level ground are, and so are
   * the two sides of a body that does the same with both, and performers of one
   * shape. Where nothing counts in seconds a slower pass is the same too. Equality
   * is that of the numbers on a grid of about a micrometre, far below a tolerance.
   *
   * It never changes an answer beyond that part. A span that nothing repeats is
   * its own, and so is one that rests on a force, on a balance, on the distance to
   * what is near, or on what another span is about to change. What stands near a copy
   * is not compared, so the check of the whole movement still decides. The cost is
   * one key for each span and for each symmetry of what is solved.
   */
  export function share(
    props: IProps,
  ): IAutoMovieStagingResult<readonly ISource[]> {
    return { success: true, value: shareSpans(props) };
  }

  /**
   * Take the corrections of one span over to another one that `share` named its copy.
   *
   * They meet the same wishes there as at their own place. A correction of a body that
   * the copy does not name is refused.
   */
  export function carry(
    props: ICarryProps,
  ): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
    return carrySolution(props);
  }
}

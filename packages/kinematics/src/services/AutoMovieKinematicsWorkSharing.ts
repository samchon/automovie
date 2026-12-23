import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Solve once what is the same several times. */
export namespace AutoMovieKinematicsWorkSharing {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The spans that are to be solved. */
    readonly spans: readonly IAutoMovieResolvedSpan[];

    /** The movement that they correct. */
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

    /** Seconds from that span to this one. */
    readonly later: number;

    /** Motion of space from that span to this one. */
    readonly by: IAutoMovieRigidTransform;

    /** Number of the symmetry of each body, by body, or -1 for none. */
    readonly symmetries: Int32Array;
  }

  /**
   * Find spans whose answers follow from one another.
   *
   * Two spans are the same when everything that their statements read is the same
   * after a shift in time, a motion of space that keeps the weight's direction
   * and a symmetry of the rigs. Passes of a cycle on level ground are, and so are
   * the two sides of a body that does the same with both. Equality is that of
   * the numbers within a small part of the tolerance, which the answer then
   * still meets.
   *
   * It never changes an answer beyond that part. A span that nothing repeats is
   * its own. The cost is one key for each span.
   */
  export function share(props: IProps): IAutoMovieStagingResult<readonly ISource[]> {
    // @todo Bring what each span reads into a common form without its time, its
    // place and its side, and compare. A long repeated motion then costs as much
    // as one pass.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsWorkSharing.share", props);
  }
}

import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Turn the declared base movements into curves. */
export namespace AutoMovieKinematicsBaseLaying {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /**
     * Way of each root that a path or its mass carries, over the whole time. A
     * base states its root's places in it.
     */
    readonly carried: readonly IAutoMovieResolvedPieces[];
  }

  /**
   * Lay all bases of a staging over its time.
   *
   * It returns one entry for each body, over the time in which it exists, in the
   * order of the staging. Between keys the value follows the pace of the base. A
   * pace that passes its end leads a coordinate on behind its last key until the
   * movement is over, while the base lasts, and it rests there. At an earlier key
   * that rate runs out beside the next movement.
   * Where one base takes over from another, both are blended over its ramp with
   * continuous value and rate, turns by the shortest way. Before every base a
   * coordinate keeps the value with which its body starts, and behind one the value at
   * which it came to rest. One that still moves at the end of a base does so over twice
   * its rate divided by the greatest acceleration that the rig states, or over the time
   * of its last piece where the rig states none. One that no base names has no curve,
   * and neither has a root without a base and without a way.
   *
   * It solves nothing: no relation and no range is looked at. So the result is
   * exact, needs no rounds and changes only where a key, a moment or a way
   * changes. A base without a ramp whose first value differs from a stated one before
   * it by more than the tolerance is refused, with the coordinate, the second and both
   * values. A smaller difference runs out until the next key. Two bases that claim one
   * coordinate at one time without a ramp are refused.
   *
   * The cost grows with the keys and the passes.
   */
  export function lay(props: IProps): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
    // @todo Join the keys of each coordinate and root into cubic pieces, blend
    // where one base follows another and carry a root along its way. It is what
    // is played wherever nothing has to be corrected.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsBaseLaying.lay", props);
  }
}

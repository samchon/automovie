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
   * continuous value and rate, turns by the shortest way. Outside every base a
   * coordinate has no curve and keeps its rest value, and a root without a base
   * and without a way has none.
   *
   * It solves nothing: no relation and no range is looked at. So the result is
   * exact, needs no rounds and changes only where a key, a moment or a way
   * changes. A jump that a base makes at its begin is a warning with its size.
   * Two bases that claim one coordinate at one time without a ramp are refused.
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

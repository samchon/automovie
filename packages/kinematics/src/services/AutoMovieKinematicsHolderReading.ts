import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Tell which relation gives each body its place. */
export namespace AutoMovieKinematicsHolderReading {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments and the phases between them. */
    readonly schedule: IAutoMovieResolvedSchedule;
  }

  /** Who holds one body during one phase. */
  export interface IHeld {
    /** Number of the body. */
    readonly body: number;

    /** Number of the phase. */
    readonly phase: number;

    /**
     * Number of the relation in whose frame its root is curved, or -1 for the
     * world. It is a relation only when that one alone gives the whole place, or when
     * all that give it lie on one link, and then it is the first of them.
     */
    readonly holder: number;

    /** Numbers of all relations that give it a part of its place, rising. */
    readonly relations: Int32Array;
  }

  /**
   * Find the holder of every body in every phase.
   *
   * A stated `lead` decides. Without one a body that is fixed leads, then one with
   * a path of its own, then the one that is nearer to what bears both. When
   * several relations place one body, or none decides, its holder is the world and
   * its root is curved there.
   *
   * Whoever lays, joins or writes the root of a body asks here, so its curves are
   * in the same frame everywhere. A body is never held by what it holds. Bodies
   * stand in the order of the staging and their phases in order of time, over the
   * time in which they exist.
   *
   * It needs no pose and has no refusal. The cost grows with the relations of each
   * phase.
   */
  export function read(props: IProps): IAutoMovieStagingResult<readonly IHeld[]> {
    // @todo Go through the relations of each phase from what is fixed outward and
    // note who leads whom. A held body then keeps its place in its holder at every
    // second between two solved ones.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsHolderReading.read", props);
  }
}

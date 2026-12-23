import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Find what a statement depends on. */
export namespace AutoMovieKinematicsStatementReads {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** Number of the statement. */
    readonly statement: number;
  }

  /** Everything whose change can change what the statement compares. */
  export interface IReads {
    /** Roots and coordinates, one entry for each body that it reads. */
    readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];

    /** Numbers of other statements that it reads, such as a relation by name. */
    readonly statements: Int32Array;

    /** Numbers of the moments at which it reads something. */
    readonly moments: Int32Array;
  }

  /**
   * List the roots, coordinates, statements and moments that a statement reads.
   *
   * The list follows from the joints alone: a frame reads every coordinate
   * between the root and its link, a common centre of mass reads all of them,
   * and the distance between two frames of one body leaves out what lies above
   * both, because that moves them together. So the list is complete, and an
   * entry in it may still have no effect in a certain pose.
   *
   * It needs no solved pose and no second. The cost grows with the frames of
   * the statement and with the depth of their links.
   */
  export function find(props: IProps): IAutoMovieStagingResult<IReads> {
    // @todo Walk from each named frame to its root, cut what both sides of a
    // comparison share and add what a rule reads. The order of solving and the
    // choice of what an edit computes again need it.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsStatementReads.find", props);
  }
}

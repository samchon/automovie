import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

/** Read one more statement against a staging that was already read. */
export namespace AutoMovieKinematicsStatementResolving {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The statement. A group, a cycle or a choice is refused. */
    readonly statement: IAutoMovieStagingStatement;
  }

  /**
   * Give a statement the same form that those of the staging have.
   *
   * Its names mean what they mean outside every group and cycle of the staging,
   * and its numbers and its rank are read by the same rules. The staging does not
   * change and no movement follows from it, so a finished motion can be asked
   * something new, such as a condition of a test or a frame that a camera follows,
   * without compiling it again.
   *
   * It refuses what the reading of a staging refuses. A moment that the staging
   * does not have is refused too, because nothing gives it a second. The cost is
   * that of one statement.
   */
  export function resolve(props: IProps): IAutoMovieStagingResult<IAutoMovieResolvedStatement> {
    // @todo Use the lookups of the reading for a single statement. The judge, the
    // film and the examination of a scene ask about motions that already exist.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsStatementResolving.resolve", props);
  }
}

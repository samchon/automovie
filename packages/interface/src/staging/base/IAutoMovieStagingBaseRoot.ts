import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";

/** The root link of a base. */
export interface IAutoMovieStagingBaseRoot {
  /**
   * The frame in which the places are stated. Absent, they are stated in the
   * frame that a path of the same body gives its root, so a base can be carried
   * along any way. Without a path it is the root's place at the begin.
   */
  readonly in?: IAutoMovieFrameReference;

  /**
   * The keys in order of time.
   *
   * @minItems 1
   */
  readonly keys: readonly IAutoMovieStagingBaseRoot.IKey[];
}
export namespace IAutoMovieStagingBaseRoot {
  /** The root at one moment. */
  export interface IKey {
    /** When. */
    readonly at: IAutoMovieInstantReference;

    /** The root link in the frame `in`. */
    readonly place: IAutoMovieRigidTransform;
  }
}

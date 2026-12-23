import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieStagingRelation } from "../relation/IAutoMovieStagingRelation";
import type { IAutoMovieClipPoint } from "./IAutoMovieClipPoint";
import type { IAutoMovieClipContactFound } from "./IAutoMovieClipContactFound";
import type { IAutoMovieClipContactStated } from "./IAutoMovieClipContactStated";

/** A touch of the recording that becomes a relation of the staging. */
export interface IAutoMovieClipContact
  extends Pick<IAutoMovieStagingRelation, "a" | "meet" | "hold" | "begin" | "end"> {
  /** Id of the relation that is made. A touch that comes again adds its number. */
  readonly id: string;

  /** What touches, on the recorded body. */
  readonly point: IAutoMovieClipPoint;

  /** End of the rig that reaches it. */
  readonly chain: string;

  /** Link of the recording at which the same chain begins. */
  readonly carrier: string;

  /** What bears it in the recording, its `+Y` along the normal. */
  readonly support: IAutoMovieClipPoint;

  /**
   * Where the support stands in the frame of the root's place, or `null` when it
   * moves and its place on it is taken from the recording.
   */
  readonly stands: IAutoMovieRigidTransform | null;

  /** When it touches. */
  readonly when: IAutoMovieClipContactStated | IAutoMovieClipContactFound;
}

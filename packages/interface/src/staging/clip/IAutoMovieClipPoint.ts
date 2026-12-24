import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";

/** A frame on a link of the recorded body, or in its world. */
export interface IAutoMovieClipPoint {
  /** Id of the link, or `null` for the world of the recording. */
  readonly link: string | null;

  /** The frame there, metres. */
  readonly at: IAutoMovieRigidTransform;
}

import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import type { FACE_MATERIALS } from "./FACE_MATERIALS";

/** A mark of the face before it is laid on the head. */
export interface IFaceMark {
  /** Id of its part in the model. */
  readonly id: string;

  /** Its place in the frame of the head. Only `x` and `y` decide, because it is laid from ahead. */
  readonly site: IAutoMovieVector3;

  /** Its shape in the frame of the site, with `z` as the height over the head, and its targets. */
  readonly mesh: IAutoMovieMesh;

  /** What it is painted with. */
  readonly material: keyof typeof FACE_MATERIALS;
}

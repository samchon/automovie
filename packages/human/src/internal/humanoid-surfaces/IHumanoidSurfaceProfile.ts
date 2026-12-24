import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanoidSurfaceSegment } from "./IHumanoidSurfaceSegment";

/** What the surfaces of a body are resolved from. A person whom nobody weighed has it too. */
export interface IHumanoidSurfaceProfile {
  /**
   * Where the rays to both ears start, in the frame of the head's bone, metres.
   * Omitted, they start at the centre of the head's solids.
   */
  readonly earRayOrigin?: IAutoMovieVector3;

  /** The rigid parts of the body. The first one of a bone counts. */
  readonly segments: readonly IHumanoidSurfaceSegment[];
}

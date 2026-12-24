import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

import type { IHumanoidSurfaceSegment } from "./IHumanoidSurfaceSegment";

/** What the surfaces of a body are resolved from. A person whom nobody weighed has it too. */
export interface IHumanoidSurfaceProfile extends Pick<
  IAutoMoviePhysicalProfile,
  "earRayOrigin"
> {
  /** The rigid parts of the body. The first one of a bone counts. */
  readonly segments: readonly IHumanoidSurfaceSegment[];
}

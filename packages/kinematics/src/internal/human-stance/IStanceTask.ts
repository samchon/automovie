import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IBearing } from "../human-support/IBearing";

export interface IStanceTask {
  readonly bearing: IBearing;
  /** A new floor contact has a known plane and no horizontal station yet. */
  readonly target?: Frame;
  /** A swinging limb reaches its apex without adding to the support hull. */
  readonly moving?: boolean;
}

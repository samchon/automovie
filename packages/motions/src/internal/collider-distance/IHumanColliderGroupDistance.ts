import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import type { IHumanColliderNearer } from "./IHumanColliderNearer";

export interface IHumanColliderGroupDistance extends IAutoMovieMotionHumanColliders.IDistance {
  group: readonly IHumanColliderNearer[];
}

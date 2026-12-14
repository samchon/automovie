import type { IAutoMovieProjectileFirstContact } from "@automovie/interface";

import type { IFixedRoundCollider } from "./IFixedRoundCollider";
import { projectileFixedRound } from "./projectileFixedRound";

export interface IPreparedProjectileCollider
  extends IAutoMovieProjectileFirstContact.ICollider {
  readonly [projectileFixedRound]?: IFixedRoundCollider;
}

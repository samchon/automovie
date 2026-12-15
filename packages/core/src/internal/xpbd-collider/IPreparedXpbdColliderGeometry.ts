import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdCollider } from "../../physics/collision/AutoMovieCoreXpbdCollider";

export interface IPreparedXpbdColliderGeometry {
  readonly box: AutoMovieCoreXpbdCollider.IBox;
  readonly support: (
    pose: IAutoMovieRigidTransform,
  ) => (direction: IAutoMovieVector3) => IAutoMovieVector3;
}

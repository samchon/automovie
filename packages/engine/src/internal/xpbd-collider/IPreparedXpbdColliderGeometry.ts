import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";

export interface IPreparedXpbdColliderGeometry {
  readonly box: AutoMovieEngineXpbdCollider.IBox;
  readonly support: (
    pose: IAutoMovieRigidTransform,
  ) => (direction: IAutoMovieVector3) => IAutoMovieVector3;
}

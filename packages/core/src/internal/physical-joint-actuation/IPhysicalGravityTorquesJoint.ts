import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type {
  IAutoMovieCorePhysicalBinding,
} from "../../physics/IAutoMovieCorePhysicalBinding";

export interface IPhysicalGravityTorquesJoint {
  index: number;
  link: IAutoMovieCorePhysicalBinding.ILink;
  parentFrame: IAutoMovieRigidTransform;
  childFrame: IAutoMovieRigidTransform;
}

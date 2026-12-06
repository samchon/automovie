import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type {
  IAutoMovieEnginePhysicalBinding,
} from "../../physics/IAutoMovieEnginePhysicalBinding";

export interface IPhysicalGravityTorquesJoint {
  index: number;
  link: IAutoMovieEnginePhysicalBinding.ILink;
  parentFrame: IAutoMovieRigidTransform;
  childFrame: IAutoMovieRigidTransform;
}

import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type {
  IResolvePhysicalSupportRedundancyJoint,
} from "./IResolvePhysicalSupportRedundancyJoint";

export interface IResolvePhysicalSupportRedundancyProbe {
  joint: IResolvePhysicalSupportRedundancyJoint;
  angle: (rotation: IAutoMovieRigidTransform["rotation"]) => number;
}

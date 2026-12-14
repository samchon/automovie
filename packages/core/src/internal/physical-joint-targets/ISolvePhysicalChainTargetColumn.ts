import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  ISolvePhysicalChainTargetJoint,
} from "./ISolvePhysicalChainTargetJoint";

export interface ISolvePhysicalChainTargetColumn {
  link: ISolvePhysicalChainTargetJoint;
  turn: (angleDeg: number) => IAutoMovieQuaternion;
  column: IAutoMovieVector3;
}

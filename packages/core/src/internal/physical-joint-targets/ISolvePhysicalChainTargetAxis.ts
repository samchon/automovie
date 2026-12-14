import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface ISolvePhysicalChainTargetAxis {
  unit: IAutoMovieVector3;
  turn: (angleDeg: number) => IAutoMovieQuaternion;
}

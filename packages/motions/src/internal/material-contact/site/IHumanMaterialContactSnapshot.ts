import type {
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type {
  IHumanPerformancePropSnapshot,
} from "./IHumanPerformancePropSnapshot";

export interface IHumanMaterialContactSnapshot {
  frame: IAutoMovieRigidTransform;
  posed: IAutoMovieMotionHumanPropReader.ISnapshot["posed"] | undefined;
  placed: IHumanPerformancePropSnapshot | undefined;
}

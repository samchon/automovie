import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

export interface IRetargetChainSample {
  time: number;
  source: readonly Frame[];
  world: readonly Frame[];
  target: Frame[];
}

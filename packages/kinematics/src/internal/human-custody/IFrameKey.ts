import type { IAutoMovieRigidTransform } from "@automovie/interface";

export interface IFrameKey {
  readonly time: number;
  readonly pose: IAutoMovieRigidTransform;
  readonly carrySocket?: IAutoMovieRigidTransform;
}

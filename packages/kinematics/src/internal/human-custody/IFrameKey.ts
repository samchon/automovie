import type { IAutoMovieRigidTransform } from "@automovie/interface";

export interface IFrameKey {
  readonly time: number;
  readonly pose: IAutoMovieRigidTransform;
  readonly spin?: {
    readonly stage?: object;
    readonly from: number;
    readonly to: number;
    readonly bias: number;
    readonly poses: (angle: number) => readonly IAutoMovieRigidTransform[];
  };
  readonly carrySocket?: IAutoMovieRigidTransform;
}

import type { IAutoMovieMotionPropLaunch, IAutoMoviePerformanceReader as Reader, IAutoMovieBodyMeasure, IAutoMovieSkeleton, AutoMovieHumanoidBone, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

export interface IClockFacts {
  readonly releases?: readonly {
    action: string; event: Reader.IInteraction; launch: IAutoMovieMotionPropLaunch;
  }[];
  readonly bars?: readonly {
    actor: string;
    skeleton: IAutoMovieSkeleton;
    sites: readonly { name: string; bone: AutoMovieHumanoidBone; frame: Frame }[];
  }[];
  readonly measures: readonly { actor: string; name: keyof IAutoMovieBodyMeasure; value: number }[];
  readonly stations: readonly { id: string; site?: string; frame: Frame }[];
}

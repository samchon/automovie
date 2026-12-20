import type { IAutoMovieBodyMeasure, IAutoMovieSkeleton, AutoMovieHumanoidBone, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

export interface IClockFacts {
  readonly bars?: readonly {
    actor: string;
    skeleton: IAutoMovieSkeleton;
    sites: readonly { name: string; bone: AutoMovieHumanoidBone; frame: Frame }[];
  }[];
  readonly measures: readonly { actor: string; name: keyof IAutoMovieBodyMeasure; value: number }[];
  readonly stations: readonly { id: string; site?: string; frame: Frame }[];
}

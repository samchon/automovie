import type { IAutoMovieVector3, AutoMovieHumanoidRegion } from "@automovie/interface";

import type { IPersonResult } from "./IPersonResult";

export interface ITargetReaders {
  nearest: (
    subject: string,
    t: number,
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ) => IPersonResult;
  region: (
    subject: string,
    t: number,
    point: IAutoMovieVector3,
  ) => AutoMovieHumanoidRegion | undefined;
}

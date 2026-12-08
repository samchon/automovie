import type {
  AutoMovieHumanoidRegion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPersonResult } from "./IPersonResult";

/** Read the nearest person and region a hit meets. */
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

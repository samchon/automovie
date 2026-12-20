import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILimbCandidate } from "./ILimbCandidate";
import type { ILimbFailure } from "./ILimbFailure";
import type { ILimbTarget } from "./ILimbTarget";

export interface ILimbPlacement {
  readonly success: true;
  readonly minimum: number;
  readonly maximum: number;
  place(
    target: ILimbTarget,
    distance: number,
    direction: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    reachError: number,
  ): ILimbCandidate | ILimbFailure;
}

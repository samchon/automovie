import type { IAutoMovieModelDirectionRequest } from "./IAutoMovieModelDirectionRequest";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Measure a displacement on one model pose. Coincident points have zero distance. */
export interface IAutoMovieModelDistanceRequest extends IAutoMovieModelDirectionRequest.IBetween {
  readonly type: "distance";
  readonly state: IAutoMovieModelReader.IState;
  /** Project the displacement onto this unit direction. Omit for Euclidean distance. */
  readonly along?: IAutoMovieModelDirectionRequest.Direction;
}

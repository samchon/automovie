import type { IAutoMovieModelDirectionRequest } from "./IAutoMovieModelDirectionRequest";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Count posed mesh intersections on a nonzero directed segment. */
export interface IAutoMovieModelCrossingsRequest extends IAutoMovieModelDirectionRequest.IBetween {
  readonly type: "crossings";
  readonly state: IAutoMovieModelReader.IState;
  /** Select part ids. Null or omission selects every drawn part. */
  readonly parts?: readonly string[] | null;
}

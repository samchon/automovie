import type {
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { SolidSplitScalar } from "./SolidSplitScalar";

export interface ISolidSplitVertex {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3 | null;
  uv: IAutoMoviePlanarPoint | null;
  color?: IAutoMovieVector3;
  relief?: number;
  distance: SolidSplitScalar;
}

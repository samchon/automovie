import type { IAutoMovieNamedId } from "../core/IAutoMovieNamedId";
import type { IAutoMovieCamera } from "./IAutoMovieCamera";
import type { IAutoMovieFog } from "./IAutoMovieFog";
import type { IAutoMovieLight } from "./IAutoMovieLight";
import type { IAutoMovieMedium } from "./IAutoMovieMedium";
import type { IAutoMovieSceneEnvironment } from "./IAutoMovieSceneEnvironment";
import type { IAutoMovieSceneNode } from "./IAutoMovieSceneNode";
import type { IAutoMovieSpace } from "./IAutoMovieSpace";

/** Detached stage for drawing and exchange. An unnamed scene uses its id as label. */
export interface IAutoMovieSceneDisplay extends IAutoMovieNamedId {
  nodes: IAutoMovieSceneNode[];
  cameras: IAutoMovieCamera[];
  lights: IAutoMovieLight[];
  space?: IAutoMovieSpace | null;
  fog?: IAutoMovieFog | null;
  medium?: IAutoMovieMedium | null;
  environment?: IAutoMovieSceneEnvironment | null;
}

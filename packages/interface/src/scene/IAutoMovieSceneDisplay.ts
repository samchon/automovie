import type { IAutoMovieCamera } from "./IAutoMovieCamera";
import type { IAutoMovieFog } from "./IAutoMovieFog";
import type { IAutoMovieLight } from "./IAutoMovieLight";
import type { IAutoMovieMedium } from "./IAutoMovieMedium";
import type { IAutoMovieSceneEnvironment } from "./IAutoMovieSceneEnvironment";
import type { IAutoMovieSceneNode } from "./IAutoMovieSceneNode";
import type { IAutoMovieSpace } from "./IAutoMovieSpace";

/**
 * Detached stage for drawing and exchange. Preserve an absent authored label.
 *
 * @todo Waits for the compiler to publish a compiled scene and a compiled edit
 *   in the form that the drawing and the exchange read. Then that published
 *   form replaces this type.
 */
export interface IAutoMovieSceneDisplay {
  id: string;
  name: string | null;
  nodes: IAutoMovieSceneNode[];
  cameras: IAutoMovieCamera[];
  lights: IAutoMovieLight[];
  space?: IAutoMovieSpace | null;
  fog?: IAutoMovieFog | null;
  /** Matter in the air. Absent or empty is clear air. */
  media?: IAutoMovieMedium[] | null;
  environment?: IAutoMovieSceneEnvironment | null;
}

import type { IAutoMovieCamera } from "./IAutoMovieCamera";
import type { IAutoMovieFog } from "./IAutoMovieFog";
import type { IAutoMovieLight } from "./IAutoMovieLight";
import type { IAutoMovieMedium } from "./IAutoMovieMedium";
import type { IAutoMovieSceneEnvironment } from "./IAutoMovieSceneEnvironment";
import type { IAutoMovieSceneNode } from "./IAutoMovieSceneNode";
import type { IAutoMovieSpace } from "./IAutoMovieSpace";

/**
 * A stage as it is drawn and written into a file: every node, camera, light and
 * medium in its place, apart from what declared it. A scene without a label keeps
 * `null` as its name.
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

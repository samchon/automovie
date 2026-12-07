import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { LEFT } from "../../../reference-frames/LEFT";

/** The quarter turn back from standing to supine. */
export const LAID: IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle(LEFT)(-90);

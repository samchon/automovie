import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { LEFT } from "../../../reference-frames/LEFT";

/** The quarter turn back from standing to supine. */
export const LAID: IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle(LEFT)(-90);

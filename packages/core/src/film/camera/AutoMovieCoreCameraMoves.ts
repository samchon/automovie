import { IAutoMovieCameraAction } from "@automovie/interface";

import { CAMERA_MOVES } from "../../internal/camera-moves/CAMERA_MOVES";

/**
 * Every member of the closed camera move union, for gating values that arrive
 * from authored JSON at runtime.
 *
 * Built from a record keyed by the union, so a move added to the interface
 * fails compilation here instead of being silently refused by every gate.
 */
export const AutoMovieCoreCameraMoves: readonly IAutoMovieCameraAction["move"][] =
  Object.keys(CAMERA_MOVES) as IAutoMovieCameraAction["move"][];

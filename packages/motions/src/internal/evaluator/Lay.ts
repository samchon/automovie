import type { IAutoMovieMotionHumanEvaluator } from "@automovie/interface";

import type { IRead } from "./IRead";
import type { Near } from "./Near";

/**
 * What a track lays over the tracks so far.
 */
export type Lay = (
  read: IRead,
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  near: Near | undefined,
) => IRead;

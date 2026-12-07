import type {
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanDefault,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanDefaults,
} from "../../authoring/AutoMovieMotionHumanDefaults";

/** Read the authored blend default in seconds. */
export function readHumanCutBlendSeconds(name: IAutoMovieMotionHumanCut.Blend): number {
  const key: IAutoMovieMotionHumanDefault.Key = `cut.${name}`;
  return AutoMovieMotionHumanDefaults.ENTRIES[key].value as number;
}

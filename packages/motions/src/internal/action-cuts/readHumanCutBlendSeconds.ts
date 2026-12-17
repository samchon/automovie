import type {
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanDefault,
} from "@automovie/interface";

import { HUMAN_DEFAULT_ENTRIES } from "../defaults/HUMAN_DEFAULT_ENTRIES";

/** Read the authored blend default in seconds. */
export function readHumanCutBlendSeconds(
  name: IAutoMovieMotionHumanCut.Blend,
): number {
  const key: IAutoMovieMotionHumanDefault.Key = `cut.${name}`;
  return HUMAN_DEFAULT_ENTRIES[key].value as number;
}

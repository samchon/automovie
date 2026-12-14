import type { IAutoMovieRestFrame } from "@automovie/interface";

import { REVERSED } from "./REVERSED";

/*
 * A left hand or finger segment, read on the hand's basis.
 */
export const LEFT_HAND: IAutoMovieRestFrame = {
  flexion: REVERSED,
  abduction: REVERSED,
};

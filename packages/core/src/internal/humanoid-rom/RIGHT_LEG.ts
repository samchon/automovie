import type { IAutoMovieRestFrame } from "@automovie/interface";

import { REVERSED } from "./REVERSED";

/*
 * A right leg's bone: abduction about Z and twist about Y.
 */
export const RIGHT_LEG: IAutoMovieRestFrame = {
  abduction: REVERSED,
  twist: REVERSED,
};

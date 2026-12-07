import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IHumanGroupSpeed } from "./IHumanGroupSpeed";

export interface IHumanGroupArticulation {
  success: true;
  keys: readonly number[];
  speed: (window: IAutoMovieMotionInterval) => IHumanGroupSpeed | undefined;
}

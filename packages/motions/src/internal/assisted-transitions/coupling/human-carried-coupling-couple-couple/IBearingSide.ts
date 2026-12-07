import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanCarried,
} from "@automovie/interface";

import type { ISeated } from "./ISeated";

/**
 * The contacts contributed by one bearer.
 */
export interface IBearingSide {
  role: string;
  row: IAutoMovieMotionHumanCarried.IRow;
  held: readonly [
    AutoMovieHumanoidRegion | null,
    AutoMovieHumanoidRegion | null,
  ];
  seats: readonly ISeated[];
}

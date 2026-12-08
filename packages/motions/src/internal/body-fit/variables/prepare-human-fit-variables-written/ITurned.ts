import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IWritten } from "./IWritten";

/**
 * A joint the variables turn, as the posture had it.
 */
export interface ITurned {
  bone: AutoMovieHumanoidBone;
  was: readonly [number, number, number];
  axes: IWritten<0 | 1 | 2>[];
}

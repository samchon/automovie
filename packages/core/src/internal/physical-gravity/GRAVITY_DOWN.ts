import type { IAutoMovieVector3 } from "@automovie/interface";

import { STANDARD_GRAVITY } from "./STANDARD_GRAVITY";

/** Standard gravity as a world vector along the canonical -Y, in m/s². */
export const GRAVITY_DOWN: Readonly<IAutoMovieVector3> = {
  x: 0,
  y: -STANDARD_GRAVITY,
  z: 0,
};

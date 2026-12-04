import type { IAutoMovieVector3 } from "@automovie/interface";

import { METRES } from "./METRES";

export function point(p: readonly number[]): IAutoMovieVector3 {
  return { x: p[0]! * METRES, y: p[1]! * METRES, z: p[2]! * METRES };
}

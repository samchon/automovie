import type { IAutoMovieVector3 } from "@automovie/interface";

export function direction(d: readonly number[]): IAutoMovieVector3 {
  return { x: d[0]!, y: d[1]!, z: d[2]! };
}

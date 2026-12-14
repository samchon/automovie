import type { IAutoMovieVector3 } from "@automovie/interface";

export function asVector(v: readonly number[]): IAutoMovieVector3 {
  return { x: v[0]!, y: v[1]!, z: v[2]! };
}

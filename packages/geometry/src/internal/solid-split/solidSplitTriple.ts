import type { IAutoMovieVector3 } from "@automovie/interface";

export function solidSplitTriple(
  buffer: readonly number[],
  i: number,
): IAutoMovieVector3 {
  return { x: buffer[i * 3]!, y: buffer[i * 3 + 1]!, z: buffer[i * 3 + 2]! };
}

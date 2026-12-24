import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ITurnedFrame } from "./ITurnedFrame";

/**
 * The rest frame, then three rotations about skew axes with rational matrices.
 *
 * The second permutes the axes exactly. The last two leave no axis in place.
 */
export const TURNED_FRAMES: readonly ITurnedFrame[] = [
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
  [[2 / 3, -1 / 3, 2 / 3], [2 / 3, 2 / 3, -1 / 3], [-1 / 3, 2 / 3, 2 / 3]],
  [[6 / 7, 2 / 7, 3 / 7], [-3 / 7, 6 / 7, 2 / 7], [-2 / 7, -3 / 7, 6 / 7]],
].map((rows: number[][]): ITurnedFrame => ({
  turn: (p: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple => [
    rows[0]![0]! * p[0] + rows[0]![1]! * p[1] + rows[0]![2]! * p[2],
    rows[1]![0]! * p[0] + rows[1]![1]! * p[1] + rows[1]![2]! * p[2],
    rows[2]![0]! * p[0] + rows[2]![1]! * p[1] + rows[2]![2]! * p[2],
  ],
  back: (p: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple => [
    rows[0]![0]! * p[0] + rows[1]![0]! * p[1] + rows[2]![0]! * p[2],
    rows[0]![1]! * p[0] + rows[1]![1]! * p[1] + rows[2]![1]! * p[2],
    rows[0]![2]! * p[0] + rows[1]![2]! * p[1] + rows[2]![2]! * p[2],
  ],
}));

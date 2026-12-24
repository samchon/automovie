import type { IAutoMovieVector3 } from "@automovie/interface";

import { sceneFrame } from "./sceneFrame";

/**
 * Where a ball thrown for a catch before the chest passes: 0.55 m ahead of who
 * waits at a mark and 1.3 m above the floor, the scenes' choice.
 *
 * @param mark Where the catcher stands and what they face.
 * @returns The point, world metres.
 * @todo Waits for `chestPass` and `handballThrow` to take a place that a
 *   partner's body gives. Then the place before the catcher's own chest
 *   replaces this point.
 */
export function chestCatch(mark: sceneFrame.IMark): IAutoMovieVector3 {
  return sceneFrame.before(mark, 0.55, 1.3);
}

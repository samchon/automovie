import type { IAutoMovieVector3 } from "@automovie/interface";

import type { prepareHumanCollidersPlaced } from "../../../../collider-placement/prepareHumanCollidersPlaced";
import { projectShape } from "../projectShape";
import { shapeFrame } from "../shapeFrame";

/**
 * The least projection of a resolved body's collider surfaces on a unit normal,
 * metres: how far the body reaches against it.
 *
 * @param placed The body's collider shapes, placed.
 * @param normal The unit normal.
 * @returns The least projection, metres along `normal`.
 */
export function supportAlong(
  placed: ReturnType<ReturnType<typeof prepareHumanCollidersPlaced>>,
  normal: IAutoMovieVector3,
): number {
  let least: number = Infinity;
  for (const { pose, shapes } of placed)
    for (const shape of shapes)
      least = Math.min(least, projectShape(shapeFrame(pose, shape), normal));
  return least;
}

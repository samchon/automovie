import type {
  IAutoMovieModelAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { GOLDEN_ANGLE } from "./GOLDEN_ANGLE";
import { checkModelCount } from "./repeats/checkModelCount";
import { placeModelLine } from "./repeats/placeModelLine";

/**
 * The shift from the starting point to one of the places spread from it.
 *
 * In a disc about `+Y` each place lies the golden angle on from the last, at the
 * radius that gives every place the same area: `vogelDiskSample` of three.js
 * `7817146e97` (`src/nodes/utils/PostProcessingUtils.js`). Along a line it is
 * where {@link placeModelLine} puts a copy.
 *
 * @throws {Error} If the place is not one of those, or the disc or line has no
 *   extent.
 */
export function spreadModelAnchor(
  spread: IAutoMovieModelAnchor.ISpread,
): IAutoMovieVector3 {
  const { index } = spread;
  const count: number = checkModelCount(spread.count);
  if (!(Number.isSafeInteger(index) && index >= 0 && index < count))
    throw new Error(`of ${count} places there is no number ${index}`);
  if ("course" in spread)
    return placeModelLine(spread.course, count, spread.spacing)[index]!.position;
  const { radius } = spread;
  if (!(radius > 0 && radius < Infinity))
    throw new Error(`a disc's radius of ${radius} is no positive length`);
  const reach: number = radius * Math.sqrt((index + 0.5) / count);
  const angle: number = index * GOLDEN_ANGLE;
  return { x: reach * Math.cos(angle), y: 0, z: reach * Math.sin(angle) };
}

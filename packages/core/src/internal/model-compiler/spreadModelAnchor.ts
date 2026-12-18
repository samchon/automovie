import type {
  IAutoMovieModelAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { scale } from "../vectors/vector3/scale";
import { GOLDEN_ANGLE } from "./GOLDEN_ANGLE";
import { checkModelCount } from "./repeats/checkModelCount";
import { placeModelLine } from "./repeats/placeModelLine";
import { shareModelPlace } from "./repeats/shareModelPlace";

/**
 * The shift from the starting point to one of the places spread from it.
 *
 * In a disc about `+Y` each place lies the golden angle on from the last, at the
 * radius that gives every place the same area: `vogelDiskSample` of three.js
 * `7817146e97` (`src/nodes/utils/PostProcessingUtils.js`). Along a line or to
 * another anchor it is where a repeat puts a copy.
 *
 * @param reach Measures the way from the starting point to another anchor, in
 *   the axes of the shift.
 * @throws {Error} If the place is not one of those, or the disc or line has no
 *   extent.
 */
export function spreadModelAnchor(
  spread: IAutoMovieModelAnchor.ISpread,
  reach: (to: IAutoMovieModelAnchor) => IAutoMovieVector3,
): IAutoMovieVector3 {
  const { index } = spread;
  if (index === "copy")
    throw new Error("only an anchor of a repeated part takes its copy's place");
  if (spread.count === undefined)
    throw new Error(`place ${index} is one of no stated count`);
  const count: number = checkModelCount(spread.count);
  if (!(Number.isSafeInteger(index) && index >= 0 && index < count))
    throw new Error(`of ${count} places there is no number ${index}`);
  if ("course" in spread)
    return placeModelLine(spread.course, spread).places[index]!.position;
  if ("to" in spread)
    return scale(reach(spread.to), shareModelPlace(index, count, spread.space));
  const { radius } = spread;
  if (!(radius > 0 && radius < Infinity))
    throw new Error(`a disc's radius of ${radius} is no positive length`);
  const out: number = radius * Math.sqrt((index + 0.5) / count);
  const angle: number = index * GOLDEN_ANGLE;
  return { x: out * Math.cos(angle), y: 0, z: out * Math.sin(angle) };
}

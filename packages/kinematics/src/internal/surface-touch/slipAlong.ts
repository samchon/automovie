import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { directSlip } from "../motion-measuring/directSlip";
import type { IRoundTouch } from "./IRoundTouch";

/**
 * Turn a way or a speed of the upper surface at a touch into `x` and `z` of the relation.
 *
 * @param rolls Axis about which the upper side states that it rolls, in the axes of the lower
 *   one, or `null`.
 * @param first Whether the upper side is the first one of the relation.
 */
export function slipAlong(
  { level: [x, z] }: Pick<IRoundTouch, "level">,
  rolls: IAutoMovieVector3 | null,
  first: boolean,
): (
  passed: IAutoMovieVector3,
) => readonly [x: number, z: number] {
  const { dot } = AutoMovieGeometryVector3;
  const axis: IAutoMovieVector3 | null = rolls &&
    { x: dot(rolls, x), y: 0, z: dot(rolls, z) };
  return (passed) => directSlip([dot(passed, x), dot(passed, z)], axis, first);
}

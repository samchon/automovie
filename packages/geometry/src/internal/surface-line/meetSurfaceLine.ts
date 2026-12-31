import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled } from "../vectors/vector3/addScaled";
import { dot } from "../vectors/vector3/dot";
import type { ISurfaceCrossing } from "./ISurfaceCrossing";
import type { ISurfaceLineBody } from "./ISurfaceLineBody";
import type { ISurfaceMeeting } from "./ISurfaceMeeting";

/**
 * Find the first place at which a line meets a solid.
 *
 * What rests on a surface sinks into it a little, and by rounding alone it lies on either side. So a
 * start that has sunk in by no more than `sunk` stands on the surface: a line that goes further in
 * meets it there, behind its start, and one that goes out does not meet it.
 *
 * @param along Unit direction.
 * @param sunk Metres along the line, 0 or more.
 * @returns `null` when the line meets nothing.
 */
export function meetSurfaceLine(
  body: ISurfaceLineBody,
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  sunk: number,
): ISurfaceMeeting | null {
  let last: ISurfaceCrossing | null = null;
  let met: ISurfaceCrossing | null = null;
  const crossings = body.approach?.(from, along, sunk) ?? body.crossings(from, along, -sunk);
  for (const one of crossings) {
    if (one.distance < 0) {
      last = one;
      continue;
    }
    if (dot(one.normal, along) >= 0 && one.distance <= sunk) continue;
    met = one;
    break;
  }
  // The start lies inside when the last thing that the line did before it was to go in.
  const found: ISurfaceCrossing | null = last !== null && dot(last.normal, along) < 0
    ? last
    : met;
  if (found === null) return null;
  const point: IAutoMovieVector3 = addScaled(from, along, found.distance);
  return { ...found, point, bend: body.bend(point, found.normal) };
}

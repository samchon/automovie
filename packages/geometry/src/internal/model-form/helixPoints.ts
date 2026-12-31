import type { IAutoMovieModelShapePath, IAutoMovieVector3 } from "@automovie/interface";

import { writeSineCosine } from "../binary64/binary64Operations";
import { MAX_COIL_BARS } from "./MAX_COIL_BARS";
import { resolvedEnd } from "./resolvedEnd";

/** Stations of an open winding about +Y, followed by its optional straight end. */
export function helixPoints(
  points: IAutoMovieModelShapePath["points"],
  { start, turns, radius, rise, segmentsPerTurn, taper = 1 }: IAutoMovieModelShapePath.IHelix,
): IAutoMovieVector3[] {
  if (points.length < 1 || points.length > 2)
    throw new RangeError("A helix needs an axis origin and at most one continuation endpoint");
  if (radius <= 0 || taper <= 0 || turns === 0 ||
      !Number.isInteger(segmentsPerTurn) || segmentsPerTurn < 1 || segmentsPerTurn > 0xffffffff)
    throw new RangeError("A helix needs a positive radius, taper and whole resolution, and nonzero turns");
  const count = Math.max(1, Math.round(Math.abs(turns) * segmentsPerTurn));
  if (count + points.length - 1 > MAX_COIL_BARS)
    throw new RangeError("The helix exceeds the coil bar capacity");
  const ends = points.map((point) => {
    if ("center" in point || "bow" in point)
      throw new RangeError("A helix needs positions or anchors");
    return "part" in point ? resolvedEnd(point) : point;
  });
  const origin = ends[0]!;
  const out: IAutoMovieVector3[] = [];
  const direction = new Float64Array(2);
  // Reduce the start before adding the advance. A whole turn must
  // return to the same radial position even at a large initial angle.
  const initial = start % 360;
  for (let i = 0; i <= count; ++i) {
    const advance = i === count ? turns : turns * i / count;
    const degrees = initial + 360 * (advance % 1);
    writeSineCosine(degrees * (Math.PI / 180), direction, 0);
    const half = degrees % 180;
    const x = origin.x + (Math.abs(half) === 90 ? 0 : radius * direction[1]!);
    const y = origin.y + rise * (i / count);
    const z = origin.z - (half === 0 ? 0 : radius * direction[0]!);
    // A large radius or rise can overflow when added to the origin.
    if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) === Infinity)
      throw new RangeError("Unrepresentable helix station");
    out.push({ x, y, z });
  }
  if (ends[1]) out.push(ends[1]);
  return out;
}

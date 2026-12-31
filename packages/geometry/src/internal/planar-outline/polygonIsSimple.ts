import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarRounding } from "../planar-area/planarRounding";
import { neighbouringRingEdges } from "../planar-region/neighbouringRingEdges";
import { findMeetingSides } from "./findMeetingSides";

/** Whether no two sides of a polygon meet but neighbours, at the corner they share. */
export function polygonIsSimple(
  polygon: readonly IAutoMovieVector2[],
): boolean {
  const n: number = polygon.length;
  if (n < 4) return true;
  return findMeetingSides(
    polygon.map((from, index) => ({ from, to: polygon[(index + 1) % n]! })),
    planarRounding(polygon, "x", "y"),
    (left, right) => !neighbouringRingEdges(n, left, right),
    "any",
  ) === null;
}

import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarRounding } from "../planar-area/planarRounding";
import { findMeetingSides } from "../planar-outline/findMeetingSides";
import { neighbouringRingEdges } from "./neighbouringRingEdges";

/** Name the first pair of non-neighbouring edges of a ring that meet. */
export function planarRingCrossingFailure(
  ring: readonly IAutoMovieVector2[],
  label: string,
): string | null {
  const found: readonly [number, number] | null = findMeetingSides(
    ring.map((from, side) => ({ from, to: ring[(side + 1) % ring.length]! })),
    planarRounding(ring, "x", "y"),
    (left, right) => !neighbouringRingEdges(ring.length, left, right),
  );
  return found &&
    `${label} crosses itself between edge ${found[0]} and edge ${found[1]}`;
}

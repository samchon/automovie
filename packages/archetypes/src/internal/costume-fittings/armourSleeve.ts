import type { IAutoMovieModelShapeTube } from "@automovie/interface";

import type { IArmourShell } from "./IArmourShell";

/**
 * A limb guard's wall: an oval tube of sixteen facets from the part's origin up.
 *
 * @param across Outer half breadth along X, metres.
 * @param along Outer half depth along Z, metres.
 * @param fitted Whether the facets' middles, not their corners, lie on these
 *   sizes, so that the round limb inside touches every facet.
 * @param arc The part of the turn it covers; all of it when absent.
 */
export function armourSleeve(
  height: IArmourShell.Length,
  across: IArmourShell.Length,
  along: IArmourShell.Length,
  wall: IArmourShell.Length,
  fitted: boolean,
  arc?: IAutoMovieModelShapeTube.IArc,
): IArmourShell.Part["shape"] {
  const inner = (outer: IArmourShell.Length): IArmourShell.Length =>
    ({ operator: "-", left: outer, right: wall });
  const breadth: IArmourShell.Length = inner(across);
  const segments = arc === undefined ? 16 : (arc.to - arc.from) / 22.5;
  if (fitted)
    return {
      type: "tube",
      segments,
      arc,
      radii: "face",
      stations: [0, height].map((y) => ({ y, outer: across, inner: breadth })),
    };
  const radius = { x: breadth, z: inner(along) };
  return {
    type: "loft",
    closed: arc === undefined,
    outer: [0, height].map((y) => ({
      y,
      radius: { x: across, z: along },
      segments,
      arc,
    })),
    inner: [0, height].map((y) => ({ y, radius, segments, arc })),
  };
}

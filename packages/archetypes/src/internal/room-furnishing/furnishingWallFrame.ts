import type { AutoMovieFurnishingWall } from "@automovie/interface";

import type { IFurnishingWallFrame } from "./IFurnishingWallFrame";

/**
 * The heading and run coordinates of one wall of a `width` by `depth` room.
 *
 * The four runs chain: each ends at the corner where the next begins, in the
 * order `-z`, `+x`, `+z`, `-x`.
 *
 * @param wall The wall.
 * @param width The room's X span, metres.
 * @param depth The room's Z span, metres.
 * @returns The heading facing into the room and the run-to-room map.
 */
export function furnishingWallFrame(
  wall: AutoMovieFurnishingWall,
  width: number,
  depth: number,
): IFurnishingWallFrame {
  const w: number = width / 2;
  const d: number = depth / 2;
  if (wall === "-z")
    return { heading: 0, at: (u: number, v: number) => [-w + u, -d + v] };
  if (wall === "+z")
    return { heading: 180, at: (u: number, v: number) => [w - u, d - v] };
  if (wall === "+x")
    return { heading: -90, at: (u: number, v: number) => [w - v, -d + u] };
  return { heading: 90, at: (u: number, v: number) => [-w + v, d - u] };
}

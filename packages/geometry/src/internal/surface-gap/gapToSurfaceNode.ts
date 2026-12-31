import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { component } from "../vectors/vector3/component";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";

/**
 * Bound from below how far the box of a node is from a straight line between two points in its frame.
 *
 * It takes the box around the line, so it is never above the distance.
 *
 * @param floor Height to which the walls of a ground go down. A node whose box ends at the height that
 *   the ground states goes on to it.
 */
export function gapToSurfaceNode(
  body: Pick<ISurfaceGapBody, "nodes" | "floor">,
  node: number,
  first: IAutoMovieVector3,
  last: IAutoMovieVector3,
  floor: number,
): number {
  const beyond = (axis: number): number => {
    const stated: number = body.nodes[8 * node + axis]!;
    const low: number = axis === 1 && stated === body.floor ? floor : stated;
    const high: number = body.nodes[8 * node + 3 + axis]!;
    const [a, b] = [component(first, axis), component(last, axis)];
    return Math.max(0, low - Math.max(a, b), Math.min(a, b) - high);
  };
  // Three differences, their squares, two sums and the root are off by less than eight roundings.
  return hypotBinary64(beyond(0), beyond(1), beyond(2)) * (1 - 4 * Number.EPSILON);
}

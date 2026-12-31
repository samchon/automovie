import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled } from "../vectors/vector3/addScaled";
import { length } from "../vectors/vector3/length";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceWay } from "./ISurfaceWay";
import type { ISurfaceWayPart } from "./ISurfaceWayPart";
import { gapToSurfaceNode } from "./gapToSurfaceNode";

/**
 * Read each triangle whose leaf can be within the asked reach of a part of a way.
 *
 * @param floor Height to which the walls of a ground go down.
 * @param asked Read again before each node, so a reader may narrow it.
 * @param isSeed Whether only the leaf is read that a descent to the nearer child finds.
 */
export function walkWayTriangles(
  body: ISurfaceGapBody,
  floor: number,
  { begin, step, error }: ISurfaceWay,
  asked: ISurfaceWayPart,
  read: (corners: readonly number[]) => void,
  isSeed: boolean = false,
): void {
  const { nodes, skips, corners } = body;
  // Two roundings in each coordinate of both ends.
  const off: number = 4 * Number.EPSILON * (length(begin) + length(step)) + error;
  if (isSeed) {
    let node: number = 0;
    while (nodes[8 * node + 7] === 0) {
      const second: number = nodes[8 * node + 6]!;
      node = gapOf(node + 1) <= gapOf(second) ? node + 1 : second;
    }
    readLeaf(node);
    return;
  }
  for (let node: number = 0; node < skips.length;) {
    if (gapOf(node) > asked.reach) {
      node = skips[node]!;
      continue;
    }
    readLeaf(node);
    ++node;
  }

  function gapOf(node: number): number {
    const [a, b]: readonly IAutoMovieVector3[] = [
      addScaled(begin, step, asked.first), addScaled(begin, step, asked.last),
    ];
    return gapToSurfaceNode(body, node, a!, b!, floor) - off;
  }

  function readLeaf(node: number): void {
    const from: number = 9 * nodes[8 * node + 6]!;
    const to: number = from + 9 * nodes[8 * node + 7]!;
    for (let at: number = from; at < to; at += 9)
      read(Array.from({ length: 9 }, (_, k): number => {
        const value: number = corners[at + k]!;
        return k % 3 === 1 && value === body.floor ? floor : value;
      }));
  }
}

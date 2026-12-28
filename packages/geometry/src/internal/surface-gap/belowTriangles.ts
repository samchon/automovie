import { weldDistance } from "../mesh-topology/weldDistance";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";

/**
 * Whether a point lies below the face of a ground, which is solid all the way down.
 *
 * The walls of the ground stand straight, so they cover nothing seen from above and are left out.
 */
export function belowTriangles(
  { nodes, skips, corners }: ISurfaceGapBody,
  x: number,
  y: number,
  z: number,
): boolean {
  // The rounding of the whole ground, which no box below it exceeds.
  const rimX: number = rimAlong(0), rimZ: number = rimAlong(2);
  for (let node: number = 0; node < nodes.length / 8;) {
    const from: number = 8 * node;
    if (
      nodes[from + 4]! <= y ||
      x < nodes[from]! - rimX || x > nodes[from + 3]! + rimX ||
      z < nodes[from + 2]! - rimZ || z > nodes[from + 5]! + rimZ
    ) {
      node = skips[node]!;
      continue;
    }
    const first: number = 9 * nodes[from + 6]!, end: number = first + 9 * nodes[from + 7]!;
    for (let at: number = first; at < end; at += 9)
      if (covers(at)) return true;
    ++node;
  }
  return false;

  function rimAlong(axis: number): number {
    return weldDistance(2 * Math.max(Math.abs(nodes[axis]!), Math.abs(nodes[3 + axis]!)));
  }
  /** Whether a triangle stands above the point. */
  function covers(at: number): boolean {
    const bx: number = corners[at +
      3]! -
      corners[at]!, bz: number = corners[at +
      5]! -
      corners[at +
      2]!;
    const cx: number = corners[at +
      6]! -
      corners[at]!, cz: number = corners[at +
      8]! -
      corners[at +
      2]!;
    const area: number = bx * cz - bz * cx;
    if (area === 0) return false;
    const px: number = x - corners[at]!, pz: number = z - corners[at + 2]!;
    const second: number = (px * cz -
      pz * cx) /
      area, third: number = (bx * pz -
      bz * px) /
      area;
    // A point beside a triangle by no more than rounding counts as over it, so that none falls between two.
    const rim: number = weldDistance(
      (Math.abs(x) + Math.abs(z) + Math.abs(bx) + Math.abs(bz) + Math.abs(cx) + Math.abs(cz)) *
        (Math.abs(bx) + Math.abs(bz) + Math.abs(cx) + Math.abs(cz)) / Math.abs(area),
    );
    if (second < -rim || third < -rim || second + third > 1 + rim) return false;
    return corners[at +
      1]! + second * (corners[at +
      4]! -
      corners[at +
      1]!) + third * (corners[at +
      7]! -
      corners[at +
      1]!) >
      y;
  }
}

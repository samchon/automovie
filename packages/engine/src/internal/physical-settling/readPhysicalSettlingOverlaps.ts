import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import type { IPhysicalSettlingBox } from "./IPhysicalSettlingBox";

/**
 * The pairs of boxes that overlap, touching included, each as its two
 * indices in ascending order, by sort and sweep on the boxes' minimum x
 * (ties by index), as the contact broadphase finds its pairs
 * (`readXpbdContactCandidates`). The work grows with the boxes and the pairs
 * found, and the result depends only on the boxes.
 */
export function readPhysicalSettlingOverlaps(scene: readonly IPhysicalSettlingBox[]): [number, number][] {
  const order: number[] = scene.map(
    (_: IPhysicalSettlingBox, index: number): number => index,
  );
  order.sort(
    (p: number, q: number): number =>
      scene[p]!.box.min.x - scene[q]!.box.min.x || p - q,
  );
  const out: [number, number][] = [];
  for (let s: number = 0; s < order.length; s++) {
    const i: number = order[s]!;
    for (let r: number = s + 1; r < order.length; r++) {
      const j: number = order[r]!;
      if (scene[j]!.box.min.x > scene[i]!.box.max.x) break;
      if (overlap(scene[i]!.box, scene[j]!.box))
        out.push(i < j ? [i, j] : [j, i]);
    }
  }
  return out;
}

/**
 * Whether two world boxes overlap, touching included.
 */
function overlap(
  a: IAutoMoviePhysicalShapeBounds.IResult,
  b: IAutoMoviePhysicalShapeBounds.IResult,
): boolean {
  return (
    a.min.x <= b.max.x &&
    b.min.x <= a.max.x &&
    a.min.y <= b.max.y &&
    b.min.y <= a.max.y &&
    a.min.z <= b.max.z &&
    b.min.z <= a.max.z
  );
}

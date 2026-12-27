import type {
  IAutoMovieMesh,
  IAutoMovieMeshTarget,
  IAutoMovieRegionRing,
  IAutoMovieVector3,
} from "@automovie/interface";

import { normalsOf } from "../mesh-building/normalsOf";
import type { ISweepMeshRing } from "./ISweepMeshRing";
import { ringGap } from "./ringGap";

/**
 * Build walls sharing each ring point, repeating a seam point per loop.
 *
 * @param closed Whether the last ring is the first one again, so that both have one normal at each point.
 */
export function smoothWalls(
  rings: ISweepMeshRing[],
  closed: boolean = false,
): IAutoMovieMesh & IAutoMovieMeshTarget {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const groups: number[][] = [];
  for (const span of rings[0]!.plan.rings as IAutoMovieRegionRing[]) {
    const first: number = positions.length / 3;
    const width: number = span.count + 1;
    const last: number = first + (rings.length - 1) * width;
    rings.forEach((ring: ISweepMeshRing, k: number): void => {
      let around: number = 0;
      for (let step: number = 0; step <= span.count; ++step) {
        const index: number = span.start + (step % span.count);
        const p: IAutoMovieVector3 = ring.points[index]!;
        positions.push(p.x, p.y, p.z);
        uvs.push(around, ring.along);
        if (step < span.count)
          around += ringGap(
            ring,
            index,
            span.start + ((step + 1) % span.count),
          );
      }
      const row: number = positions.length / 3 - width;
      if (!closed || (k > 0 && k + 1 < rings.length))
        groups.push([row, row + span.count]);
    });
    if (closed)
      for (let step: number = 0; step < span.count; ++step)
        groups.push(step === 0
          ? [first, first + span.count, last, last + span.count]
          : [first + step, last + step]);
    for (let leg: number = 0; leg + 1 < rings.length; ++leg)
      for (let step: number = 0; step < span.count; ++step) {
        const nearHead: number = first + leg * width + step;
        const farHead: number = nearHead + width;
        indices.push(
          farHead,
          nearHead,
          nearHead + 1,
          farHead,
          nearHead + 1,
          farHead + 1,
        );
      }
  }
  return {
    positions,
    normals: normalsOf(positions, indices, groups),
    uvs,
    indices,
    skin: null,
  };
}

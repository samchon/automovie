import type {
  IAutoMovieMesh,
  IAutoMovieMeshTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { emptyMeshTarget } from "../mesh-building/emptyMeshTarget";
import { pushFlatTriangle } from "../mesh-building/pushFlatTriangle";
import type { ISweepMeshRing } from "./ISweepMeshRing";
import { ringGap } from "./ringGap";

/** Build walls whose triangles own their corners and plane normals. */
export function flatWalls(
  rings: ISweepMeshRing[],
): IAutoMovieMesh & IAutoMovieMeshTarget {
  const target: IAutoMovieMeshTarget =
    emptyMeshTarget();
  for (const span of rings[0]!.plan.rings) {
    let nearArounds: Float64Array = new Float64Array(span.count + 1);
    let farArounds: Float64Array = new Float64Array(span.count + 1);
    fillArounds(rings[0]!, span.start, span.count, nearArounds);
    for (let leg: number = 0; leg + 1 < rings.length; ++leg) {
      const near: ISweepMeshRing = rings[leg]!;
      const far: ISweepMeshRing = rings[leg + 1]!;
      fillArounds(far, span.start, span.count, farArounds);
      for (let step: number = 0; step < span.count; ++step) {
        const head: number = span.start + step;
        const tail: number = span.start + ((step + 1) % span.count);
        const c0: readonly [IAutoMovieVector3, number, number] = [
          far.points[head]!,
          farArounds[step]!,
          far.along,
        ];
        const c1: readonly [IAutoMovieVector3, number, number] = [
          near.points[head]!,
          nearArounds[step]!,
          near.along,
        ];
        const c2: readonly [IAutoMovieVector3, number, number] = [
          near.points[tail]!,
          nearArounds[step + 1]!,
          near.along,
        ];
        const c3: readonly [IAutoMovieVector3, number, number] = [
          far.points[tail]!,
          farArounds[step + 1]!,
          far.along,
        ];
        pushFlatTriangle(target, [c0, c1, c2]);
        pushFlatTriangle(target, [c0, c2, c3]);
      }
      const swapped: Float64Array = nearArounds;
      nearArounds = farArounds;
      farArounds = swapped;
    }
  }
  return { ...target, skin: null };
}

function fillArounds(
  ring: ISweepMeshRing,
  start: number,
  count: number,
  out: Float64Array,
): void {
  let around: number = 0;
  out[0] = 0;
  for (let step: number = 0; step < count; ++step) {
    const head: number = start + step;
    const tail: number = start + ((step + 1) % count);
    around += ringGap(ring, head, tail);
    out[step + 1] = around;
  }
}

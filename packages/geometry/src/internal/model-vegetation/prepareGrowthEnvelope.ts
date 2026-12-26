import type {
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieMesh,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { createMeshRayCaster } from "../mesh-ray-query/createMeshRayCaster";
import { createMeshWindingQuery } from "../mesh-winding/createMeshWindingQuery";
import type { IGrowthEnvelope } from "./IGrowthEnvelope";

/**
 * Prepare the two questions a trimmed growth asks of any closed mesh: whether a point
 * lies in it, and where a straight section leaves it.
 */
export function prepareGrowthEnvelope(mesh: IAutoMovieMesh): IGrowthEnvelope {
  const caster: IAutoMovieDetailedMeshRayCaster = createMeshRayCaster(mesh);
  const winding: ReturnType<typeof createMeshWindingQuery> = createMeshWindingQuery(mesh);
  const contains = ({ x, y, z }: IAutoMovieVector3): boolean => {
    const { inside, surface } = winding([x, y, z]);
    return inside || surface;
  };
  return {
    contains,
    exit(from, to) {
      const along: readonly [number, number, number] = [to.x - from.x, to.y - from.y, to.z - from.z];
      const length: number = hypotBinary64(along[0], along[1], along[2]);
      if (length === 0) return contains(from) ? null : 0;
      const hits: readonly number[] = caster
        .allHits([from.x, from.y, from.z], along, length)
        .map(({ distance }): number => distance / length);
      // Between two hits the section is on one side only, so its middle answers for it.
      const ends: readonly number[] = [0, ...hits];
      for (const [i, share] of ends.entries()) {
        const next: number = ends[i + 1] ?? 1;
        if (next <= share) continue;
        const middle: number = (share + next) / 2;
        if (!contains({
          x: from.x + along[0]! * middle,
          y: from.y + along[1]! * middle,
          z: from.z + along[2]! * middle,
        }))
          return share;
      }
      return null;
    },
  };
}

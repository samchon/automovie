import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMeasureMeshClearance,
  IAutoMovieMesh,
  IAutoMovieMeshClearanceWitness,
} from "@automovie/interface";

import type { IMeasureMeshClearanceResultItem } from "./IMeasureMeshClearanceResultItem";
import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";
import type { ITriangleTree } from "./ITriangleTree";
import { barycentric } from "./barycentric";
import { depth } from "./depth";
import { depthAxes } from "./depthAxes";
import { overlappingTriangles } from "./overlappingTriangles";
import { prepareMeshClearanceClip } from "./prepareMeshClearanceClip";
import { triangleTree } from "./triangleTree";
import { triangles } from "./triangles";

const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;

export function measureMeshClearance(
  front: IAutoMovieMesh,
  back: IAutoMovieMesh,
  axis: "x" | "y" | "z",
  visit?: (witness: IAutoMovieMeshClearanceWitness) => void,
): IAutoMovieMeasureMeshClearance.IResult {
  const axes: readonly number[] = depthAxes(axis);
  const fronts: IProjectedClearanceTriangle[] = triangles(front, axes);
  const backs: IProjectedClearanceTriangle[] = triangles(back, axes);
  const clip: (ReturnType<typeof prepareMeshClearanceClip> | undefined)[] =
    backs.map((t: IProjectedClearanceTriangle) =>
      t.area === 0 ? undefined : prepareMeshClearanceClip(t),
    );
  // A hierarchy rejects disjoint projected regions before polygon clipping.
  // Touching bounds survive: an edge or point can own the minimum depth.
  const tree: ITriangleTree | null = triangleTree(
    backs.filter((t: IProjectedClearanceTriangle): boolean => t.area !== 0),
  );
  const result: IMeasureMeshClearanceResultItem[] = [];
  fronts.forEach(
    (a: IProjectedClearanceTriangle, triangle: number): void => {
      if (a.area === 0) return;
      let minimum: number = Infinity;
      for (const b of overlappingTriangles(tree, a.bounds))
        for (const point of clip[b.ordinal]!(a.points)) {
          const weights: number[] = barycentric(a, point);
          const upper: number = depth(a, weights);
          const lower: number = depth(b, barycentric(b, point));
          const gap: number = upper - lower;
          // Interpolated depths of finite corners and their gap can overflow.
          if (
            overflowsBinary64(upper) ||
            overflowsBinary64(lower) ||
            overflowsBinary64(gap)
          )
            throw new Error("Mesh clearance arithmetic must remain finite.");
          minimum = Math.min(minimum, gap);
          visit?.({
            triangle,
            backTriangle: b.ordinal,
            vertices: [...a.vertices],
            weights,
            gap,
          });
        }
      if (minimum !== Infinity) result.push({ triangle, minimum });
    },
  );
  return result;
}

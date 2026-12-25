import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector as Vector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSurfacePatch } from "../../geometry/surface/IAutoMovieSurfacePatch";
import type { IPatchMesh } from "./IPatchMesh";
import type { IPatchRim } from "./IPatchRim";
import { assemblePatchOperators } from "./assemblePatchOperators";
import { patchTriangleNormal } from "./patchTriangleNormal";
import { readPatchBend } from "./readPatchBend";
import { readPatchEdges } from "./readPatchEdges";
import { atan2Binary64 } from "../binary64/binary64Operations";

/** Measure on the drawn triangles how well a patch keeps its neighbours. */
export function measurePatchErrors(
  boundaries: readonly (readonly IAutoMovieSurfacePatch.IBoundarySegment[])[],
  mesh: IPatchMesh,
  rim: IPatchRim,
): Pick<IAutoMovieSurfacePatch.IErrors, "tangent" | "curvature"> {
  const count: number = mesh.positions.length / 3;
  const edges = readPatchEdges(mesh.triangles, count)!;
  let tangent: number | null = null;
  boundaries.flat().forEach(({ neighbour }, v): void => {
    if (neighbour === undefined) return;
    const w: number = rim.next[v]!;
    const edge = edges.get(Math.min(v, w) * count + Math.max(v, w));
    if (edge === undefined) return;
    const tip: number = v < w ? edge.leftTip : edge.rightTip;
    const facing: AutoMovieVector3Tuple = patchTriangleNormal(
      mesh.positions,
      v,
      w,
      tip,
    );
    const normal: AutoMovieVector3Tuple = Vector.add(...neighbour.normals);
    tangent = Math.max(
      tangent ?? 0,
      atan2Binary64(
        Vector.norm(Vector.cross(facing, normal)),
        Vector.dot(facing, normal),
      ),
    );
  });
  let curvature: number | null = null;
  if (rim.order.includes(2)) {
    const operators = assemblePatchOperators(mesh);
    const bend: Float64Array = readPatchBend(mesh, rim, operators);
    for (let v: number = 0; v < mesh.fixed; ++v)
      // A vertex without an area has no curvature to read.
      if (rim.order[v] === 2 && operators.areas[v]! > 0) {
        let sum: number = 0;
        for (let d: number = 0; d < 3; ++d)
          sum += bend[3 * v + d]! * rim.normals[3 * v + d]!;
        curvature = Math.max(
          curvature ?? 0,
          Math.abs(sum - rim.curvatures[v]!),
        );
      }
  }
  return { tangent, curvature };
}

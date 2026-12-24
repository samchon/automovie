import type {
  AutoMovieMeshDepthAxis,
  IAutoMovieMesh,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import * as AutoMovieGeometryMeshTopologyOperations from "../../operations/AutoMovieGeometryMeshTopologyOperations";
import { depthAxes } from "../mesh-clearance/depthAxes";
import { measureMeshClearance } from "../mesh-clearance/measureMeshClearance";
import type { ISeparateMeshSequenceInterval } from "./ISeparateMeshSequenceInterval";

const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;
const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;

export function separateMeshSequence(
  meshes: readonly IAutoMovieMesh[],
  axis: AutoMovieMeshDepthAxis,
  clearance: number = 0,
): IAutoMovieMesh[] {
  const { x, y, z } = depthAxes(axis)[2];
  if (clearance < 0)
    throw new Error("Mesh separation clearance must be nonnegative.");
  const intervals: ISeparateMeshSequenceInterval[] = meshes.map(
    (mesh: IAutoMovieMesh): { minimum: number; maximum: number } => {
      triangleIndicesOf(mesh, "Mesh clearance (complete triangle buffers)");
      let minimum: number = Infinity;
      let maximum: number = -Infinity;
      for (let i: number = 0; i < mesh.positions.length; i += 3) {
        const depth: number =
          x * mesh.positions[i]! +
          y * mesh.positions[i + 1]! +
          z * mesh.positions[i + 2]!;
        minimum = Math.min(minimum, depth);
        maximum = Math.max(maximum, depth);
      }
      return { minimum, maximum };
    },
  );
  const travel: number[] = new Array<number>(meshes.length).fill(0);
  for (let later: number = 1; later < meshes.length; later++) {
    travel[later] = travel[later - 1]!;
    for (let earlier: number = 0; earlier < later; earlier++) {
      // Nondecreasing translations only enlarge an already-clear depth gap.
      // This conservative interval proof avoids clipping distant pairs while
      // retaining all close and overlapping pairs, including non-neighbours.
      if (intervals[later]!.minimum - intervals[earlier]!.maximum >= clearance)
        continue;
      for (const { minimum } of measureMeshClearance(
        meshes[later]!,
        meshes[earlier]!,
        axis,
      ))
        travel[later] = Math.max(
          travel[later]!,
          travel[earlier]! + (clearance - minimum),
        );
    }
    // Accumulated finite translations can overflow binary64.
    if (overflowsBinary64(travel[later]!))
      throw new Error("Mesh separation translation overflows.");
  }
  const centre: number = (travel.at(-1) ?? 0) / 2;
  return meshes.map((mesh: IAutoMovieMesh, index: number): IAutoMovieMesh => {
    const result: IAutoMovieMesh = structuredClone(mesh);
    const moved: number = travel[index]! - centre;
    for (let i: number = 0; i < result.positions.length; i += 3)
      for (const [c, share] of [x, y, z].entries()) {
        result.positions[i + c]! += share * moved;
        if (overflowsBinary64(result.positions[i + c]!))
          throw new Error("Mesh separation positions overflow.");
      }
    return result;
  });
}

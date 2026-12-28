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
  const [uAxis, vAxis, dAxis] = depthAxes(axis);
  const { x: ux, y: uy, z: uz } = uAxis;
  const { x: vx, y: vy, z: vz } = vAxis;
  const { x, y, z } = dAxis;
  if (clearance < 0)
    throw new Error("Mesh separation clearance must be nonnegative.");
  const intervals: ISeparateMeshSequenceInterval[] = meshes.map(
    (mesh: IAutoMovieMesh): ISeparateMeshSequenceInterval => {
      triangleIndicesOf(mesh, "Mesh clearance (complete triangle buffers)");
      const pos: ArrayLike<number> = mesh.positions;
      let uMin: number = Infinity;
      let uMax: number = -Infinity;
      let vMin: number = Infinity;
      let vMax: number = -Infinity;
      let minimum: number = Infinity;
      let maximum: number = -Infinity;
      for (let i: number = 0; i < pos.length; i += 3) {
        const px: number = pos[i]!;
        const py: number = pos[i + 1]!;
        const pz: number = pos[i + 2]!;
        const u: number = ux * px + uy * py + uz * pz;
        const v: number = vx * px + vy * py + vz * pz;
        const depth: number = x * px + y * py + z * pz;
        if (u < uMin) uMin = u;
        if (u > uMax) uMax = u;
        if (v < vMin) vMin = v;
        if (v > vMax) vMax = v;
        if (depth < minimum) minimum = depth;
        if (depth > maximum) maximum = depth;
      }
      return { uMin, uMax, vMin, vMax, minimum, maximum };
    },
  );
  const travel: number[] = new Array<number>(meshes.length).fill(0);
  for (let later: number = 1; later < meshes.length; later++) {
    let laterTravel: number = travel[later - 1]!;
    const laterBox: ISeparateMeshSequenceInterval = intervals[later]!;
    for (let earlier: number = 0; earlier < later; earlier++) {
      const earlierBox: ISeparateMeshSequenceInterval = intervals[earlier]!;
      // Meshes with disjoint 2D transverse projections along the depth axis
      // never overlap in the clearance plane.
      if (
        laterBox.uMax < earlierBox.uMin ||
        earlierBox.uMax < laterBox.uMin ||
        laterBox.vMax < earlierBox.vMin ||
        earlierBox.vMax < laterBox.vMin
      )
        continue;
      // Nondecreasing translations only enlarge an already-clear depth gap.
      // Check both unshifted and already-accumulated shift gaps before calling
      // exact clearance measurement.
      const earlierTravel: number = travel[earlier]!;
      if (
        laterBox.minimum - earlierBox.maximum >= clearance ||
        laterBox.minimum + laterTravel - (earlierBox.maximum + earlierTravel) >=
          clearance
      )
        continue;
      for (const { minimum } of measureMeshClearance(
        meshes[later]!,
        meshes[earlier]!,
        axis,
      ))
        laterTravel = Math.max(
          laterTravel,
          earlierTravel + (clearance - minimum),
        );
    }
    travel[later] = laterTravel;
    // Accumulated finite translations can overflow binary64.
    if (overflowsBinary64(laterTravel))
      throw new Error("Mesh separation translation overflows.");
  }
  const centre: number = (travel.at(-1) ?? 0) / 2;
  return meshes.map((mesh: IAutoMovieMesh, index: number): IAutoMovieMesh => {
    const result: IAutoMovieMesh = structuredClone(mesh);
    const moved: number = travel[index]! - centre;
    const dx: number = x * moved;
    const dy: number = y * moved;
    const dz: number = z * moved;
    const pos: number[] | Float32Array = result.positions;
    for (let i: number = 0; i < pos.length; i += 3) {
      const nx: number = pos[i]! + dx;
      const ny: number = pos[i + 1]! + dy;
      const nz: number = pos[i + 2]! + dz;
      // Adding translated displacement to extreme coordinates can overflow binary64.
      if (
        overflowsBinary64(nx) ||
        overflowsBinary64(ny) ||
        overflowsBinary64(nz)
      )
        throw new Error("Mesh separation positions overflow.");
      pos[i] = nx;
      pos[i + 1] = ny;
      pos[i + 2] = nz;
    }
    return result;
  });
}

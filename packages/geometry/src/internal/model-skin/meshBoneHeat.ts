import type {
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieMesh,
  IAutoMovieMeshRayQueryOptions,
  IAutoMovieVector3,
} from "@automovie/interface";

import { castRayHierarchy } from "../mesh-ray-query/castRayHierarchy";
import { createMeshRayCaster } from "../mesh-ray-query/createMeshRayCaster";
import { refitRayHierarchyBoxes } from "../mesh-ray-query/refitRayHierarchyBoxes";
import { meshWeldDistance } from "../mesh-topology/meshWeldDistance";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import type { IBoneHeat } from "./IBoneHeat";
import type { IBoneHeatInput } from "./IBoneHeatInput";
import { boneHeat } from "./boneHeat";

/**
 * How far each vertex of a mesh follows each bone, by {@link boneHeat}.
 *
 * The way to a bone runs inside the body if it leaves the vertex away from the side to which
 * the mesh faces there and meets no triangle before the bone.
 *
 * @param mesh A surface that faces outward. It may be open and in several pieces.
 * @param rayCaster Optional prebuilt mesh ray caster for `mesh`, avoiding a redundant BVH build.
 */
export function meshBoneHeat(
  { positions, indices }: Pick<IAutoMovieMesh, "positions"> & {
    readonly indices: ArrayLike<number>;
  },
  bones: IBoneHeatInput["bones"],
  held?: IBoneHeatInput["held"],
  joints?: IBoneHeatInput["joints"],
  rayCaster?: Pick<IAutoMovieDetailedMeshRayCaster, "blocked">,
  holdMore?: IBoneHeatInput["holdMore"],
): IBoneHeat {
  const vertexCount: number = positions.length / 3;
  const vertices: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
    vertexCount,
  );
  for (let i: number = 0, p: number = 0; i < vertexCount; ++i, p += 3)
    vertices[i] = {
      x: positions[p]!,
      y: positions[p + 1]!,
      z: positions[p + 2]!,
    };
  const facing: Float64Array = new Float64Array(positions.length);
  for (let t: number = 0; t < indices.length; t += 3) {
    const ia: number = indices[t]!;
    const ib: number = indices[t + 1]!;
    const ic: number = indices[t + 2]!;
    const pa: number = 3 * ia, pb: number = 3 * ib, pc: number = 3 * ic;
    const ax: number = positions[pa]!, ay: number = positions[pa +
      1]!, az: number = positions[pa +
      2]!;
    const abx: number = positions[pb]! -
      ax, aby: number = positions[pb +
      1]! -
      ay, abz: number = positions[pb +
      2]! -
      az;
    const acx: number = positions[pc]! -
      ax, acy: number = positions[pc +
      1]! -
      ay, acz: number = positions[pc +
      2]! -
      az;
    const nx: number = aby * acz - abz * acy;
    const ny: number = abz * acx - abx * acz;
    const nz: number = abx * acy - aby * acx;
    facing[pa]! += nx;
    facing[pa + 1]! += ny;
    facing[pa + 2]! += nz;
    facing[pb]! += nx;
    facing[pb + 1]! += ny;
    facing[pb + 2]! += nz;
    facing[pc]! += nx;
    facing[pc + 1]! += ny;
    facing[pc + 2]! += nz;
  }
  const tolerance: number = meshWeldDistance(positions);
  const twiceTol: number = 2 * tolerance;
  const twiceTolSq: number = twiceTol * twiceTol;
  const caster = rayCaster ?? createMeshRayCaster({
    positions,
    indices: indices as number[],
    normals: null,
    uvs: null,
    skin: null,
  });
  const origin: [number, number, number] = [0, 0, 0];
  const direction: [number, number, number] = [0, 0, 0];
  // A run of hidden bars often lies behind one face. Retest that face with
  // the same ray kernel and travel interval before entering the full tree.
  let witness: ReturnType<typeof prepareWitness> | undefined;
  let blocker: number = -1;
  const record: IAutoMovieMeshRayQueryOptions = {
    acceptTriangle(triangle: number): boolean {
      blocker = triangle;
      return true;
    },
  };
  function prepareWitness(): (maximum: number) => boolean {
    const leaf: IRayHierarchy = {
      box: new Float64Array(6),
      leftChild: Int32Array.of(-1),
      rightChild: Int32Array.of(-1),
      first: Int32Array.of(0),
      span: Int32Array.of(1),
      order: Int32Array.of(-1),
      corner: new Float64Array(9),
    };
    const one: IAutoMovieDetailedMeshRayCaster = castRayHierarchy(leaf);
    // Refit from the three copied corners. The caster keeps the mesh ordinal.
    const local: IRayHierarchy = { ...leaf, order: Int32Array.of(0) };
    const corners: number[] = [0, 1, 2];
    return (maximum: number): boolean => {
      if (leaf.order[0] !== blocker) {
        for (let k: number = 0; k < 3; ++k) {
          const v: number = 3 * indices[3 * blocker + k]!;
          for (let a: number = 0; a < 3; ++a)
            leaf.corner[3 * k + a] = positions[v + a]!;
        }
        refitRayHierarchyBoxes(
          local,
          leaf.corner,
          corners,
          undefined,
          leaf.box,
        );
        leaf.order[0] = blocker;
      }
      return one.blocked(origin, direction, maximum, tolerance);
    };
  }
  function blocked(maximum: number): boolean {
    if (blocker >= 0) {
      if ((witness ??= prepareWitness())(maximum)) return true;
      blocker = -1;
    }
    return caster.blocked(origin, direction, maximum, tolerance, record);
  }
  let rayVertex: number = -1;
  let visible: boolean = false;
  return boneHeat({
    vertices,
    triangles: indices,
    bones,
    tolerance,
    ...(held && { held }),
    ...(holdMore && { holdMore }),
    ...(joints && { joints }),
    sees: (i, point) => {
      const p: number = 3 * i;
      const fx: number = positions[p]!, fy: number = positions[p + 1]!, fz: number = positions[p + 2]!;
      const wx: number = point.x - fx, wy: number = point.y - fy, wz: number = point.z - fz;
      const lenSq: number = wx * wx + wy * wy + wz * wz;
      if (lenSq <= twiceTolSq) return true;
      if (wx * facing[p]! + wy * facing[p + 1]! + wz * facing[p + 2]! > 0)
        return false;
      // Bars meeting at a joint can produce a run of identical rays. Each
      // bone still gets its own vote, but the mesh is crossed once per run.
      if (
        rayVertex === i &&
        Object.is(direction[0], wx) &&
        Object.is(direction[1], wy) &&
        Object.is(direction[2], wz)
      ) return visible;
      const length: number = Math.sqrt(lenSq);
      // The triangles at the vertex are met at its own place, which counts for none.
      if (rayVertex !== i) blocker = -1;
      rayVertex = i;
      origin[0] = fx; origin[1] = fy; origin[2] = fz;
      direction[0] = wx; direction[1] = wy; direction[2] = wz;
      visible = !blocked(length - tolerance);
      return visible;
    },
  });
}

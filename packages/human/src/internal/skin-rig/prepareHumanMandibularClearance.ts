import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

import { prepareHumanOcclusalHeight } from "./prepareHumanOcclusalHeight";

/**
 * Bound soft motion relative to the rigid lower vestibule.
 * A direct face shape leaves the lower jaw at rest and omits the turn.
 *
 * At a rest distance g from the attached lining a relative displacement shorter than g
 * cannot reach it. Apply the lip compression law to that length. The wall is the attached
 * lining below the occlusal plane. It moves rigidly at the lips, so the same distance
 * serves every pose. IPC Toolkit bounds the first advance of its collision detection so.
 *
 * @param mouth Rest anatomy in millimetres.
 * @param positions Skin positions in metres.
 * @param indices Triangles of the skin including the lining.
 * @param bound One for each attached lining vertex.
 * @param jawWeights Mandibular weight per vertex.
 * @returns The constraint on the soft displacement, or null without a wall.
 */
export function prepareHumanMandibularClearance(
  mouth: IAutoMovieHumanOralAnatomy,
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  bound: Uint8Array,
  jawWeights: Float64Array,
): ((
  v: number,
  point: readonly number[],
  carried: readonly number[],
  soft: Float64Array,
  place?: (point: readonly number[], out: number[]) => void,
) => void) | null {
  const vertexCount: number = positions.length / 3;
  const remap: Int32Array = new Int32Array(vertexCount).fill(-1);
  let remapCount: number = 0;
  const vertices: number[] = [];
  const faces: number[] = [];
  let lowX: number = Infinity;
  let lowY: number = Infinity;
  let lowZ: number = Infinity;
  let highX: number = -Infinity;
  let highY: number = -Infinity;
  let highZ: number = -Infinity;

  function emitCorner(v: number): void {
    let mapped: number = remap[v]!;
    if (mapped === -1) {
      mapped = remapCount++;
      remap[v] = mapped;
      const off: number = 3 * v;
      const x: number = positions[off]!;
      const y: number = positions[off + 1]!;
      const z: number = positions[off + 2]!;
      vertices.push(x, y, z);
      if (x < lowX) lowX = x;
      if (x > highX) highX = x;
      if (y < lowY) lowY = y;
      if (y > highY) highY = y;
      if (z < lowZ) lowZ = z;
      if (z > highZ) highZ = z;
    }
    faces.push(mapped);
  }

  const plane: (x: number, z: number) => number =
    prepareHumanOcclusalHeight(mouth);
  function lower(v: number): boolean {
    const i: number = 3 * v;
    return (
      1000 * positions[i + 1]! <
      plane(1000 * positions[i]!, 1000 * Math.abs(positions[i + 2]!))
    );
  }

  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    if (
      !bound[a] ||
      !bound[b] ||
      !bound[c] ||
      !lower(a) ||
      !lower(b) ||
      !lower(c)
    )
      continue;
    emitCorner(a);
    emitCorner(b);
    emitCorner(c);
  }
  if (faces.length === 0) return null;

  const nearest: ReturnType<
    typeof AutoMovieGeometryMeshInspectionOperations.prepareNearestSurfacePoint
  > = AutoMovieGeometryMeshInspectionOperations.prepareNearestSurfacePoint(
    vertices,
    faces,
  );
  const depthReady: Uint8Array = new Uint8Array(vertexCount);
  const gapCache: Float64Array = new Float64Array(vertexCount);
  const supportCache: Float64Array = new Float64Array(vertexCount);
  const line: number = mouth.stomion / 1000;
  const height: number = mouth.lower / 1000;
  const moved: number[] = [0, 0, 0];
  return (
    v: number,
    point: readonly number[],
    carried: readonly number[],
    soft: Float64Array,
    place?: (point: readonly number[], out: number[]) => void,
  ): void => {
    const i: number = 3 * v;
    const y: number = positions[i + 1]!;
    if (y >= line) return;
    const rigid: readonly number[] =
      place === undefined || jawWeights[v] === 1 ? carried : moved;
    if (rigid === moved) place!(point, moved);
    const dx: number = carried[0]! - rigid[0]! + soft[i]!;
    const dy: number = carried[1]! - rigid[1]! + soft[i + 1]!;
    const dz: number = carried[2]! - rigid[2]! + soft[i + 2]!;
    const travel: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
    if (travel === 0) return;
    const reach: number = 2 * travel;
    let gap: number;
    let support: number;
    if (depthReady[v] === 0) {
      const px: number = positions[i]!;
      const pz: number = positions[i + 2]!;
      if (
        px < lowX - reach ||
        px > highX + reach ||
        y < lowY - reach ||
        y > highY + reach ||
        pz < lowZ - reach ||
        pz > highZ + reach
      )
        return;
      gap = nearest([px, y, pz])!.distance;
      support =
        AutoMovieGeometryUnitStepOperations.smootherstepClamped((line - y) / height);
      gapCache[v] = gap;
      supportCache[v] = support;
      depthReady[v] = 1;
    } else {
      gap = gapCache[v]!;
      support = supportCache[v]!;
    }
    // Blend back to the requested shift where at most half the gap
    // is consumed. The full bound applies before the shift reaches it.
    if (gap >= reach) return;
    const relief: number =
      support *
      AutoMovieGeometryUnitStepOperations.smootherstepClamped(2 - gap / travel) *
      (1 - gap / AutoMovieGeometryMath.hypot(gap, travel));
    soft[i]! -= relief * dx;
    soft[i + 1]! -= relief * dy;
    soft[i + 2]! -= relief * dz;
  };
}

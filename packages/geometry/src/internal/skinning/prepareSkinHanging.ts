import type {
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareNearestSurfacePoint } from "../mesh-nearest/prepareNearestSurfacePoint";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import type { ISkinStance } from "./ISkinStance";
import { prepareSkinJacobians } from "./prepareSkinJacobians";

/**
 * Prepare to hang rigid meshes on a skin, so that they follow its joints.
 *
 * Each vertex takes the weights of the place of the skin that is nearest to it, and keeps its way
 * from there. The blend of the joints then turns that way with the skin. What the skin itself adds
 * to its blend, such as its targets, its correctives and its contact, does not reach what hangs on it.
 *
 * @param skin The skin at rest. It has faces.
 * @param stance How the skin stands while the meshes lie on it. Absent: at rest.
 * @returns A copy of a mesh at rest with its weights. With `anchor` the whole mesh hangs on the
 *   place that is nearest to that point, so it moves as one piece where the skin blends rigidly.
 */
export function prepareSkinHanging(
  skin: IAutoMovieMesh,
  stance?: ISkinStance,
): (mesh: IAutoMovieMesh, anchor?: IAutoMovieVector3) => IAutoMovieMesh {
  const { influences: stride = 4, joints, boneIndices, weights, binds, method }: IAutoMovieMeshSkin = skin.skin!;
  const indices: ArrayLike<number> = triangleIndicesOf(skin, "skin");
  const nearest: ReturnType<typeof prepareNearestSurfacePoint> =
    prepareNearestSurfacePoint(stance?.positions ?? skin.positions, indices);

  return (mesh, anchor) => {
    const count: number = mesh.positions.length / 3;
    const positions: number[] = Array.from(mesh.positions);
    const palette = new Array<number>(stride * count).fill(0);
    const blend = new Array<number>(stride * count).fill(0);
    let width = stride;
    let end = 0;
    let starts: Uint32Array | undefined;
    const hung: IAutoMovieMeshSkin = {
      joints: [...joints],
      boneIndices: palette,
      weights: blend,
      ...(binds && { binds: structuredClone(binds) }),
      ...(method && { method }),
    };
    // Only a mesh authored in a pose needs to be carried back to rest.
    const homes = new Float64Array(stance ? 3 * count : 0);
    const ways = new Float64Array(stance ? 3 * count : 0);
    const fixed = anchor && count ? nearest([anchor.x, anchor.y, anchor.z]) : undefined;
    for (let vertex = 0; vertex < count; ++vertex) {
      const at = 3 * vertex;
      const hit = (fixed ?? nearest([positions[at]!, positions[at + 1]!, positions[at + 2]!]))!;
      if (stance)
        for (let axis = 0; axis < 3; ++axis)
          ways[at + axis] = positions[at + axis]! - hit.point[axis]!;
      if (fixed && vertex > 0) {
        palette.copyWithin(width * vertex, 0, width);
        blend.copyWithin(width * vertex, 0, width);
        if (stance) homes.copyWithin(at, 0, 3);
        continue;
      }
      const { triangle, weights: shares } = hit;
      const carried = new Map<number, number>();
      for (let corner = 0; corner < 3; ++corner) {
        const row = indices[3 * triangle + corner]!;
        const share = shares[corner]!;
        if (stance)
          for (let axis = 0; axis < 3; ++axis)
            homes[at + axis]! += share * skin.positions[3 * row + axis]!;
        for (let slot = stride * row; slot < stride * (row + 1); ++slot) {
          const weight = share * weights[slot]!;
          if (weight > 0) {
            const joint = boneIndices[slot]!;
            carried.set(joint, (carried.get(joint) ?? 0) + weight);
          }
        }
      }
      // A triangle can name three disjoint palettes. Keep every joint and
      // record row boundaries only if the original stride is too small.
      const kept = [...carried].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
      if (kept.length > width) {
        width = kept.length;
        if (fixed) palette.length = blend.length = count * width;
        else starts ??= Uint32Array.from({ length: count }, (_, i) => i * stride);
      }
      if (starts) starts[vertex] = end;
      const whole = kept.reduce((sum, [, weight]) => sum + weight, 0);
      for (const [slot, [joint, weight]] of kept.entries()) {
        palette[end + slot] = joint;
        blend[end + slot] = weight / whole;
      }
      end += starts ? kept.length : stride;
    }
    hung.influences = width;
    if (starts) {
      // Work backwards so widening a row cannot overwrite unread rows.
      palette.length = blend.length = count * width;
      for (let i = count - 1; i >= 0; --i) {
        const start = starts[i]!;
        const to = width * i;
        palette.copyWithin(to, start, end).fill(0, to + end - start, to + width);
        blend.copyWithin(to, start, end).fill(0, to + end - start, to + width);
        end = start;
      }
    }
    const normals: number[] | null = mesh.normals && Array.from(mesh.normals);
    if (stance && count > 0) {
      // An anchor assigns the same influence row to every vertex.
      const rows = fixed ? 1 : count;
      const source = fixed ? {
        ...mesh,
        positions: positions.slice(0, 3),
        skin: { ...hung, weights: blend.slice(0, width), boneIndices: palette.slice(0, width) },
      } : { ...mesh, positions, skin: hung };
      const turns = prepareSkinJacobians(source, stance.rest)(
        stance.bones,
        Int32Array.from({ length: rows }, (_, vertex) => vertex),
        new Float64Array(9 * rows),
      );
      for (let vertex: number = 0; vertex < count; ++vertex) {
        const turn = fixed ? turns : turns.subarray(9 * vertex, 9 * vertex + 9);
        const way: readonly number[] = turnBack(
          turn,
          ways.subarray(3 * vertex, 3 * vertex + 3),
        );
        for (let axis: number = 0; axis < 3; ++axis)
          positions[3 * vertex +
          axis] = homes[3 * vertex +
          axis]! + way[axis]!;
        if (!normals) continue;
        // A normal at rest is what the transposed blend makes of the one in the pose.
        const [x, y, z] = normals.slice(
          3 * vertex,
          3 * vertex + 3,
        ) as [number, number, number];
        const back: readonly number[] = [0, 1, 2].map(
          (axis) => turn[axis]! * x + turn[axis + 3]! * y + turn[axis + 6]! * z,
        );
        const length: number = Math.sqrt(
          back.reduce((sum, one) => sum + one * one, 0),
        );
        for (let axis: number = 0; axis < 3; ++axis)
          normals[3 * vertex +
          axis] = length > 0 ? back[axis]! / length : back[axis]!;
      }
    }
    return { ...mesh, positions, normals, skin: hung };
  };
}

/** Solve `turn * x = way` by its cofactors. A blend that has collapsed leaves the way as it is. */
function turnBack(
  turn: ArrayLike<number>,
  way: ArrayLike<number>,
): readonly number[] {
  const cofactor = (row: number, column: number): number => {
    const [a, b] = [(row + 1) % 3, (row + 2) % 3] as const;
    const [c, d] = [(column + 1) % 3, (column + 2) % 3] as const;
    return turn[3 * a +
      c]! * turn[3 * b +
      d]! -
      turn[3 * a +
      d]! * turn[3 * b +
      c]!;
  };
  const volume: number = turn[0]! * cofactor(0, 0) +
    turn[1]! * cofactor(0, 1) +
    turn[2]! * cofactor(0, 2);
  if (volume === 0) return Array.from(way);
  return [0, 1, 2].map((column) =>
    (cofactor(0, column) * way[0]! + cofactor(1, column) * way[1]! + cofactor(2, column) * way[2]!) / volume);
}

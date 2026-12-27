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
    const hung: IAutoMovieMeshSkin = {
      joints: [...joints],
      influences: stride,
      boneIndices: new Array<number>(stride * count).fill(0),
      weights: new Array<number>(stride * count).fill(0),
      ...(binds && { binds: structuredClone(binds) }),
      ...(method && { method }),
    };
    /** The place of each vertex on the skin at rest, and its way from the place where the skin lies now. */
    const homes: Float64Array = new Float64Array(3 * count);
    const ways: Float64Array = new Float64Array(3 * count);
    for (let vertex: number = 0; vertex < count; ++vertex) {
      const at: number[] = positions.slice(3 * vertex, 3 * vertex + 3);
      const { triangle, weights: shares, point } = nearest(
        anchor ? [anchor.x, anchor.y, anchor.z] : at,
      )!;
      const carried: Map<number, number> = new Map();
      for (let corner: number = 0; corner < 3; ++corner) {
        const row: number = indices[3 * triangle + corner]!;
        const share: number = shares[corner]!;
        for (let axis: number = 0; axis < 3; ++axis)
          homes[3 * vertex +
          axis]! += share * skin.positions[3 * row +
          axis]!;
        for (let slot: number = stride *
          row; slot < stride * (row +
          1); ++slot) {
          const weight: number = share * weights[slot]!;
          if (weight > 0)
            carried.set(boneIndices[slot]!, (carried.get(boneIndices[slot]!) ?? 0) + weight);
        }
      }
      // Three corners can name more joints than one vertex holds, and the lightest of them go.
      const kept: readonly (readonly [number, number])[] = [...carried].sort((
        a,
        b,
      ) => b[1] - a[1] || a[0] - b[0]).slice(
        0,
        stride,
      );
      const whole: number = kept.reduce((sum, [, weight]) => sum + weight, 0);
      for (const [slot, [joint, weight]] of kept.entries()) {
        hung.boneIndices[stride * vertex + slot] = joint;
        hung.weights[stride * vertex + slot] = weight / whole;
      }
      for (let axis: number = 0; axis < 3; ++axis)
        ways[3 * vertex +
        axis] = at[axis]! - point[axis]!;
    }
    const normals: number[] | null = mesh.normals && Array.from(mesh.normals);
    if (stance && count > 0) {
      const turns: Float64Array = prepareSkinJacobians({ ...mesh, positions, skin: hung }, stance.rest)(
        stance.bones,
        Int32Array.from({ length: count }, (_, vertex) => vertex),
        new Float64Array(9 * count),
      );
      for (let vertex: number = 0; vertex < count; ++vertex) {
        const turn: Float64Array = turns.subarray(9 * vertex, 9 * vertex + 9);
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

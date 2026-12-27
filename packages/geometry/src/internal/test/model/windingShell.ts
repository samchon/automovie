import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * Three unit boxes have 36 triangles, above the direct summation limit.
 * Reverse the last triangle to leave unbalanced edges without changing
 * any position, face bounds, triangle count or set of used vertices.
 */
export function windingShell(unbalanced: boolean): {
  mesh: IAutoMovieMesh;
  reads: () => number;
} {
  const vertices: number[] = [];
  const indices: number[] = [];
  for (let box = 0; box < 3; box++) {
    for (let corner = 0; corner < 8; corner++)
      vertices.push(3 * box + (corner & 1), (corner >> 1) & 1, (corner >> 2) & 1);
    for (const index of [
      0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4,
      2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
    ]) indices.push(8 * box + index);
  }
  if (unbalanced) indices.splice(-3, 3, 17, 21, 23);
  let count = 0;
  const positions = new Proxy(vertices, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/.test(key)) count++;
      return Reflect.get(target, key, receiver);
    },
  });
  return {
    mesh: { positions, indices, normals: null, skin: null, uvs: null },
    reads: () => count,
  };
}

/**
 * Prepare the storing of a skin's morph targets from their vertex shifts.
 *
 * A target lists every vertex of a triangle with a moved corner, a moved
 * vertex with its shift and every other with none. Its normal delta is the
 * moved surface's area-weighted vertex normal, the rest normals' rule, minus
 * the rest normal, so the shading follows the shape the target makes. The
 * triangles round each vertex are gathered once and serve every target.
 *
 * @param mesh The skin's rest positions, area-weighted unit normals and
 *   triangles.
 * @returns For a shift per vertex and the vertices it moves, the target's
 *   ascending indices, position deltas and normal deltas; the caller clears
 *   its shifts.
 */
export function prepareHumanSkinTargetShape(mesh: {
  positions: ArrayLike<number>;
  normals: ArrayLike<number>;
  indices: ArrayLike<number>;
}): (
  shift: Float64Array,
  moved: readonly number[],
) => { indices: number[]; positions: number[]; normals: number[] } {
  const vertexCount: number = mesh.positions.length / 3;
  const triangleCount: number = mesh.indices.length / 3;
  const fanStarts: Int32Array = new Int32Array(vertexCount + 1);
  for (let k: number = 0; k < 3 * triangleCount; ++k)
    ++fanStarts[mesh.indices[k]! + 1]!;
  for (let v: number = 0; v < vertexCount; ++v)
    fanStarts[v + 1]! += fanStarts[v]!;
  const fans: Int32Array = new Int32Array(3 * triangleCount);
  const next: Int32Array = fanStarts.slice(0, vertexCount);
  for (let k: number = 0; k < 3 * triangleCount; ++k)
    fans[next[mesh.indices[k]!]!++] = Math.floor(k / 3);
  const turned: Uint8Array = new Uint8Array(vertexCount);
  const stamps: Int32Array = new Int32Array(triangleCount);
  let stamp: number = 0;
  const accumulated: Float64Array = new Float64Array(3 * vertexCount);
  return (
    shift: Float64Array,
    moved: readonly number[],
  ): { indices: number[]; positions: number[]; normals: number[] } => {
    const turnedVertices: number[] = [];
    for (const v of moved)
      for (let q: number = fanStarts[v]!; q < fanStarts[v + 1]!; ++q)
        for (let k: number = 3 * fans[q]!; k < 3 * fans[q]! + 3; ++k) {
          const u: number = mesh.indices[k]!;
          if (turned[u] === 1) continue;
          turned[u] = 1;
          turnedVertices.push(u);
        }
    ++stamp;
    for (const u of turnedVertices)
      for (let q: number = fanStarts[u]!; q < fanStarts[u + 1]!; ++q) {
        const t: number = fans[q]!;
        if (stamps[t] === stamp) continue;
        stamps[t] = stamp;
        const ia: number = mesh.indices[3 * t]!;
        const ib: number = mesh.indices[3 * t + 1]!;
        const ic: number = mesh.indices[3 * t + 2]!;
        const ax: number = mesh.positions[3 * ia]! + shift[3 * ia]!;
        const ay: number = mesh.positions[3 * ia + 1]! + shift[3 * ia + 1]!;
        const az: number = mesh.positions[3 * ia + 2]! + shift[3 * ia + 2]!;
        const abx: number = mesh.positions[3 * ib]! + shift[3 * ib]! - ax;
        const aby: number =
          mesh.positions[3 * ib + 1]! + shift[3 * ib + 1]! - ay;
        const abz: number =
          mesh.positions[3 * ib + 2]! + shift[3 * ib + 2]! - az;
        const acx: number = mesh.positions[3 * ic]! + shift[3 * ic]! - ax;
        const acy: number =
          mesh.positions[3 * ic + 1]! + shift[3 * ic + 1]! - ay;
        const acz: number =
          mesh.positions[3 * ic + 2]! + shift[3 * ic + 2]! - az;
        const nx: number = aby * acz - abz * acy;
        const ny: number = abz * acx - abx * acz;
        const nz: number = abx * acy - aby * acx;
        for (let k: number = 3 * t; k < 3 * t + 3; ++k) {
          const v: number = mesh.indices[k]!;
          if (turned[v] === 0) continue;
          accumulated[3 * v]! += nx;
          accumulated[3 * v + 1]! += ny;
          accumulated[3 * v + 2]! += nz;
        }
      }

    turnedVertices.sort((a: number, b: number): number => a - b);
    const positions: number[] = new Array<number>(3 * turnedVertices.length);
    const normals: number[] = new Array<number>(3 * turnedVertices.length);
    turnedVertices.forEach((v: number, r: number): void => {
      const x: number = accumulated[3 * v]!;
      const y: number = accumulated[3 * v + 1]!;
      const z: number = accumulated[3 * v + 2]!;
      const length: number = Math.hypot(x, y, z);
      const scale: number = length > 1e-12 ? 1 / length : 0;
      for (let a: number = 0; a < 3; ++a)
        positions[3 * r + a] = shift[3 * v + a]!;
      normals[3 * r] = length > 1e-12 ? x * scale - mesh.normals[3 * v]! : 0;
      normals[3 * r + 1] =
        length > 1e-12 ? y * scale - mesh.normals[3 * v + 1]! : 0;
      normals[3 * r + 2] =
        length > 1e-12 ? z * scale - mesh.normals[3 * v + 2]! : 0;
    });
    for (const v of turnedVertices) {
      turned[v] = 0;
      accumulated.fill(0, 3 * v, 3 * v + 3);
    }
    return { indices: turnedVertices, positions, normals };
  };
}

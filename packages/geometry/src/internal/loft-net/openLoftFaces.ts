import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

type Vector = readonly [number, number, number];

/** Mean ratio of a face below which it is opened, one for an even face and zero for a line. ESTIMATE: a smallest angle of about ten degrees. */
const THIN: number = 0.2;

/** Most rounds. Each opens faces that the one before has made room for. */
const ROUNDS: number = 8;

/** Shares of the way to the middle of its neighbours that a vertex tries. */
const TRIES: readonly number[] = [1, 0.5, 0.25];

/**
 * Open thin and turned faces by moving their vertices over the skin.
 *
 * A vertex goes towards the middle of its neighbours and stays there only if the worst
 * face round it gets better, which is the smart Laplacian smoothing of meshes.
 *
 * @param count Vertices that can move. Any others are their reflections across x = 0, in the same order.
 * @param moves Whether a vertex has left the place that the net knows. A thin face round one that has not is the net's own, and stays.
 * @param land Bring a vertex from a place onto the skin, and tell the place and the normal there.
 */
export function openLoftFaces({ indices, positions, normals, count, moves, land }: {
  readonly indices: Uint32Array;
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  readonly count: number;
  readonly moves: (id: number) => boolean;
  readonly land: (id: number, point: Vector) => { readonly point: Vector; readonly normal: Vector };
}): void {
  const total: number = positions.length / 3;
  /** Faces round each vertex, only where one is looked at. */
  const rounds: Map<number, number[]> = new Map();
  for (let i: number = 0; i < indices.length; ++i) {
    const id: number = indices[i]!;
    if (id >= count || !moves(id)) continue;
    const known: number[] | undefined = rounds.get(id);
    const face: number = i - i % 3;
    if (known) known.push(face);
    else rounds.set(id, [face]);
  }
  const read = (from: Float64Array, id: number): Vector => [from[3 * id]!, from[3 * id + 1]!, from[3 * id + 2]!];
  const put = (id: number, point: Vector, normal: Vector): void => {
    positions.set(point, 3 * id);
    normals.set(normal, 3 * id);
    if (total === count) return;
    positions.set([-point[0], point[1], point[2]], 3 * (id + count));
    normals.set([-normal[0], normal[1], normal[2]], 3 * (id + count));
  };
  /** Mean ratio of a face, negative where it lies turned over. */
  const qualityOf = (face: number): number => {
    const ids: readonly number[] = [indices[face]!, indices[face + 1]!, indices[face + 2]!];
    const [a, b, c] = ids.map((id) => read(positions, id)) as [Vector, Vector, Vector];
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const across: Vector = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const facing: number = ids.reduce((sum, id) =>
      sum + across[0] * normals[3 * id]! + across[1] * normals[3 * id + 1]! + across[2] * normals[3 * id + 2]!, 0);
    const [wx, wy, wz] = [vx - ux, vy - uy, vz - uz];
    const edges: number = ux * ux + uy * uy + uz * uz + vx * vx + vy * vy + vz * vz + wx * wx + wy * wy + wz * wz;
    return Math.sign(facing) * 2 * Math.sqrt(3) * hypotBinary64(...across) / (edges || 1);
  };
  const worstOf = (faces: readonly number[]): number => faces.reduce((least, face) => Math.min(least, qualityOf(face)), 1);
  for (let round: number = 0; round < ROUNDS; ++round) {
    let opened: boolean = false;
    for (const [id, faces] of rounds) {
      let worst: number = worstOf(faces);
      if (worst >= THIN) continue;
      const [point, normal]: [Vector, Vector] = [read(positions, id), read(normals, id)];
      // Every neighbour lies on two faces of a closed mesh, so it counts evenly.
      const others: number[] = faces.flatMap((face) => [indices[face]!, indices[face + 1]!, indices[face + 2]!]).filter((other) => other !== id);
      const way = [0, 1, 2].map((a) => others.reduce((sum, other) => sum + positions[3 * other + a]!, 0) / others.length - point[a]!) as [number, number, number];
      let best: { readonly point: Vector; readonly normal: Vector } = { point, normal };
      for (const share of TRIES) {
        const landed = land(id, [point[0] + share * way[0], point[1] + share * way[1], point[2] + share * way[2]]);
        put(id, landed.point, landed.normal);
        const now: number = worstOf(faces);
        if (now > worst) [worst, best, opened] = [now, landed, true];
      }
      put(id, best.point, best.normal);
    }
    if (!opened) break;
  }
}

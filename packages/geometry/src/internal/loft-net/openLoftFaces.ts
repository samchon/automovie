import { THIN_FACE } from "./THIN_FACE";
import { rateLoftFace } from "./rateLoftFace";

type Vector = readonly [number, number, number];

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
 * @param thin Faces that are thin in the net already, and how much. They stay while they keep half of their form.
 * @param land Bring a vertex from a place onto the skin, and tell the place and the normal there.
 */
export function openLoftFaces({ indices, positions, normals, count, thin, land }: {
  readonly indices: Uint32Array;
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  readonly count: number;
  readonly thin: { readonly faces: Uint32Array; readonly forms: Float64Array };
  readonly land: (id: number, point: Vector) => { readonly point: Vector; readonly normal: Vector };
}): void {
  const total: number = positions.length / 3;
  const own: ReadonlyMap<number, number> = new Map(Array.from(thin.faces, (face, i) => [3 * face, thin.forms[i]!]));
  /** Mean ratio of a face. One that is as thin in the net itself counts as open. */
  const formOf = (face: number): number => {
    const form: number = rateLoftFace(indices, positions, normals, face);
    return form > 0 && form >= (own.get(face) ?? Infinity) / 2 ? 1 : form;
  };
  /** Faces round each vertex, only where one is looked at. */
  const rounds: Map<number, number[]> = new Map();
  for (let face: number = 0; face < indices.length; face += 3) {
    if (formOf(face) >= THIN_FACE) continue;
    for (let i: number = face; i < face + 3; ++i) if (indices[i]! < count) rounds.set(indices[i]!, []);
  }
  if (!rounds.size) return;
  // The neighbours can become thin by the opening, so they are looked at as well.
  const beside: Set<number> = new Set();
  for (let i: number = 0; i < indices.length; ++i)
    if (rounds.has(indices[i]!)) for (let j: number = i - i % 3; j < i - i % 3 + 3; ++j) if (indices[j]! < count) beside.add(indices[j]!);
  for (const id of beside) if (!rounds.has(id)) rounds.set(id, []);
  for (let i: number = 0; i < indices.length; ++i) rounds.get(indices[i]!)?.push(i - i % 3);

  const read = (from: Float64Array, id: number): Vector => [from[3 * id]!, from[3 * id + 1]!, from[3 * id + 2]!];
  const put = (id: number, point: Vector, normal: Vector): void => {
    positions.set(point, 3 * id);
    normals.set(normal, 3 * id);
    if (total === count) return;
    positions.set([-point[0], point[1], point[2]], 3 * (id + count));
    normals.set([-normal[0], normal[1], normal[2]], 3 * (id + count));
  };
  const worstOf = (faces: readonly number[]): number => faces.reduce((least, face) => Math.min(least, formOf(face)), 1);
  for (let round: number = 0; round < ROUNDS; ++round) {
    let opened: boolean = false;
    for (const [id, faces] of rounds) {
      let worst: number = worstOf(faces);
      if (worst >= THIN_FACE) continue;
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

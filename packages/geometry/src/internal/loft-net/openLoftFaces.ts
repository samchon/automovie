import { THIN_FACE } from "./THIN_FACE";
import type { prepareLoftGraph } from "./prepareLoftGraph";
import { rateLoftFace } from "./rateLoftFace";

type Vector = readonly [number, number, number];
type Landing = { readonly point: Vector; readonly normal: Vector; readonly accept?: () => void };

/** Most rounds. Each opens faces that the one before has made room for. */
const ROUNDS: number = 8;

/** Shares of the way to the middle of its neighbours that a vertex tries. */
const TRIES: readonly number[] = [1, 0.5, 0.25];

/** Share of its form that a face keeps which is thin in the net already. ESTIMATE: below it the smallest angle of a needle is less than two thirds of its own. */
const KEPT: number = 2 / 3;

/**
 * Open thin and turned faces by moving their vertices over the skin.
 *
 * A vertex goes towards the middle of its neighbours and stays there only if the worst
 * face round it gets better, which is the smart Laplacian smoothing of meshes.
 *
 * @param count Vertices that can move. Any others are their reflections across x = 0, in the same order.
 * @param thin Faces that are thin in the net already, and how much. They stay while they keep most of their form.
 * @param land Bring a vertex from a place onto the skin, and tell the place and the normal there.
 */
export function openLoftFaces({ indices, positions, normals, count, thin, land, graph }: {
  readonly indices: Uint32Array;
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  readonly count: number;
  readonly thin: { readonly faces: Uint32Array; readonly forms: Float64Array };
  readonly land: (id: number, point: Vector) => Landing;
  readonly graph: Pick<ReturnType<typeof prepareLoftGraph>, "incident" | "starts">;
}): void {
  const total: number = positions.length / 3;
  const own: ReadonlyMap<number, number> = new Map(Array.from(thin.faces, (face, i) => [3 * face, thin.forms[i]!]));
  /** Mean ratio of a face. One that is as thin in the net itself counts as open. */
  const formOf = (face: number): number => {
    const form: number = rateLoftFace(indices, positions, normals, face);
    return form > 0 && form >= KEPT * (own.get(face) ?? Infinity) ? 1 : form;
  };
  const { starts, incident } = graph;
  const around = (id: number): Uint32Array => incident.subarray(starts[id]!, starts[id + 1]!);
  // A move affects the faces of both partners, including either diagonal across the plane.
  const rounds = new Set<number>();
  for (let face = 0; face < indices.length; face += 3) {
    if (formOf(face) >= THIN_FACE) continue;
    for (let i = face; i < face + 3; ++i) rounds.add(indices[i]! % count);
  }
  if (!rounds.size) return;
  for (const id of [...rounds]) {
    for (let v = id; v < total; v += count) for (const face of around(v))
      for (let i = face; i < face + 3; ++i) rounds.add(indices[i]! % count);
  }

  const read = (from: Float64Array, id: number): Vector => [from[3 * id]!, from[3 * id + 1]!, from[3 * id + 2]!];
  const put = (id: number, point: Vector, normal: Vector): void => {
    positions.set(point, 3 * id);
    normals.set(normal, 3 * id);
    if (total === count) return;
    positions.set([-point[0], point[1], point[2]], 3 * (id + count));
    normals.set([-normal[0], normal[1], normal[2]], 3 * (id + count));
  };
  const worstOf = (id: number): number => {
    let least = 1;
    for (let v = id; v < total; v += count) for (const face of around(v)) least = Math.min(least, formOf(face));
    return least;
  };
  for (let round: number = 0; round < ROUNDS; ++round) {
    let opened: boolean = false;
    for (const id of rounds) {
      let worst: number = worstOf(id);
      if (worst >= THIN_FACE) continue;
      const [point, normal]: [Vector, Vector] = [read(positions, id), read(normals, id)];
      // Every neighbour lies on two faces of a closed mesh, so it counts evenly.
      const others: number[] = Array.from(around(id)).flatMap((face) => [indices[face]!, indices[face + 1]!, indices[face + 2]!]).filter((other) => other !== id);
      const way = [0, 1, 2].map((a) => others.reduce((sum, other) => sum + positions[3 * other + a]!, 0) / others.length - point[a]!) as [number, number, number];
      let best: Landing = { point, normal };
      for (const share of TRIES) {
        const landed = land(id, [point[0] + share * way[0], point[1] + share * way[1], point[2] + share * way[2]]);
        put(id, landed.point, landed.normal);
        const now: number = worstOf(id);
        if (now > worst) [worst, best, opened] = [now, landed, true];
      }
      put(id, best.point, best.normal);
      best.accept?.();
    }
    if (!opened) break;
  }
}

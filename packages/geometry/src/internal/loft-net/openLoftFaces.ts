import { findWidestLoftStep } from "../loft-solid/findWidestLoftStep";
import { THIN_FACE } from "./THIN_FACE";
import type { prepareLoftGraph } from "./prepareLoftGraph";
import { rateLoftFace } from "./rateLoftFace";
import { relieveLoftFaces } from "./relieveLoftFaces";
import { untangleLoftFaces } from "./untangleLoftFaces";

type Vector = readonly [number, number, number];
type Landing = {
  readonly point: Vector;
  readonly normal: Vector;
  /** Whether the point has reached the skin. */
  readonly landed: boolean;
  readonly accept?: () => void;
};

/** Most rounds. Each opens faces that the one before has made room for. */
const ROUNDS: number = 8;

/** Landing budget per vertex in one round, including the full step. */
const TRIES: number = 3;

/** Share of its form that a face keeps which is thin in the net already. ESTIMATE: below it the smallest angle of a needle is less than two thirds of its own. */
const KEPT: number = 2 / 3;

/**
 * Open thin and turned faces by moving their vertices over the skin.
 *
 * A bent rim can put the mean of the neighbours outside its inward sides.
 * Maximise the least clearance from those sides in the tangent plane,
 * then improve the mean ratio. Judge the step after landing, on every
 * face that moves with either partner. Faces that stay so are unfolded
 * together with all vertices round them, as `untangleLoftFaces.ts` tells.
 *
 * @param count Vertices that can move. Any others are their reflections across x = 0, in the same order.
 * @param thin Faces that are thin in the net already, and how much. They stay while they keep most of their form.
 * @param land Bring a vertex from a place onto the skin, and tell the place, the normal there and whether it lies on the skin. A place that does not is never taken.
 * @returns A vertex of every face that is thin or turned over at last.
 */
export function openLoftFaces({ indices, positions, normals, count, thin, land, graph, observe }: {
  /** Observe the existing solves and projections without another landing. A null direction means no solution. */
  readonly observe?: ((
    round: number, id: number, trial: number, way: Vector | null, share: number,
    worst: number, now: number, landed?: Landing,
  ) => void) | undefined;
  readonly indices: Uint32Array;
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  readonly count: number;
  readonly thin: { readonly faces: Uint32Array; readonly forms: Float64Array };
  readonly land: (id: number, point: Vector) => Landing;
  readonly graph: Pick<ReturnType<typeof prepareLoftGraph>, "incident" | "starts">;
}): readonly number[] {
  const total: number = positions.length / 3;
  const own: ReadonlyMap<number, number> = new Map(
    Array.from(thin.faces, (face, i) => [3 * face, thin.forms[i]!]),
  );
  /** Sentinel outside the mean-ratio range [-1, 1] marking an unrated face. */
  const UNRATED: number = 2;
  /** What each face has been rated since one of its corners was last put anywhere. */
  const forms: Float64Array = new Float64Array(indices.length / 3).fill(UNRATED);
  /** Mean ratio of a face. One that is as thin in the net itself counts as open. */
  const formOf = (face: number): number => {
    const known: number = forms[face / 3]!;
    if (known !== UNRATED) return known;
    const rated: number = rateLoftFace(indices, positions, normals, face);
    const form: number = rated > 0 && rated >= KEPT * (own.get(face) ?? Infinity) ? 1 : rated;
    forms[face / 3] = form;
    return form;
  };
  const { starts, incident } = graph;
  const around = (id: number): Uint32Array => incident.subarray(
    starts[id]!,
    starts[id + 1]!,
  );
  const bad: Set<number> = new Set();
  for (let face: number = 0; face < indices.length; face += 3) if (formOf(face) < THIN_FACE) bad.add(face);
  /** Faces of which a corner was put somewhere since they were looked at. */
  const touched: Set<number> = new Set();
  /** Faces that are thin or turned over, by their first corner. */
  const left = (): readonly number[] => {
    for (const face of touched)
      if (formOf(face) < THIN_FACE) bad.add(face);
      else bad.delete(face);
    touched.clear();
    return [...bad].sort((a, b) => a - b);
  };
  // A move affects the faces of both partners, including either diagonal across the plane.
  const rounds = new Set<number>();
  const gather = (faces: readonly number[]): void => {
    rounds.clear();
    for (const face of faces)
      for (let i = face; i < face + 3; ++i) rounds.add(indices[i]! % count);
  };
  gather(left());
  if (!rounds.size) return [];

  const read = (from: Float64Array, id: number): Vector => [
    from[3 * id]!,
    from[3 * id + 1]!,
    from[3 * id + 2]!,
  ];
  const put = (id: number, point: Vector, normal: Vector): void => {
    positions.set(point, 3 * id);
    normals.set(normal, 3 * id);
    for (let v: number = id; v < total; v += count) for (const face of around(v)) {
      forms[face / 3] = UNRATED;
      touched.add(face);
    }
    if (total === count) return;
    positions.set([-point[0], point[1], point[2]], 3 * (id + count));
    normals.set([-normal[0], normal[1], normal[2]], 3 * (id + count));
  };
  const worstOf = (id: number, turned?: ReadonlySet<number>): number => {
    let least = 1;
    for (let v = id; v < total; v += count) for (const face of around(v)) {
      const form = formOf(face);
      // A better minimum can still move an inversion onto a sound face.
      if (form <= 0 && turned && !turned.has(face)) return -Infinity;
      least = Math.min(least, form);
    }
    return least;
  };
  const sidesCache: ([number, number][] | undefined)[] = new Array<undefined>(count);
  const sidesOf = (id: number): readonly [number, number][] => {
    let cached: [number, number][] | undefined = sidesCache[id];
    if (!cached) {
      cached = [];
      for (const face of around(id)) {
        const corner: number = indices[face] === id
          ? 0
          : indices[face + 1] === id
            ? 1
            : 2;
        cached.push([
          indices[face + (corner + 1) % 3]!,
          indices[face + (corner + 2) % 3]!,
        ]);
      }
      sidesCache[id] = cached;
    }
    return cached;
  };
  /** Move one vertex where its faces are the most open, and tell whether that opens them further. */
  const widen = (id: number, round: number): boolean => {
    let worst: number = 1;
    let turned: Set<number> | undefined;
    for (let v: number = id; v < total; v += count) {
      for (const face of around(v)) {
        const form: number = formOf(face);
        if (form <= 0) {
          turned ??= new Set<number>();
          turned.add(face);
        }
        if (form < worst) worst = form;
      }
    }
    if (worst >= 1) return false;
    const way = findWidestLoftStep({
      positions,
      normals,
      vertex: id,
      sides: sidesOf(id),
      form: worst,
    });
    if (!way) {
      observe?.(round, id, -1, null, 0, worst, worst);
      return false;
    }
    const [point, normal]: [Vector, Vector] = [
      read(positions, id),
      read(normals, id),
    ];
    let best: Pick<Landing, "point" | "normal" | "accept"> = { point, normal };
    let writtenPoint: Vector = point;
    let writtenNormal: Vector = normal;
    let opened: boolean = false;
    let share: number = 1;
    for (let trial: number = 0; trial < TRIES; ++trial) {
      const landed = land(id, [
        point[0] + share * way[0],
        point[1] + share * way[1],
        point[2] + share * way[2],
      ]);
      const unchanged: boolean =
        landed.point[0] === point[0] &&
        landed.point[1] === point[1] &&
        landed.point[2] === point[2] &&
        landed.normal[0] === normal[0] &&
        landed.normal[1] === normal[1] &&
        landed.normal[2] === normal[2];
      let now: number;
      if (unchanged && writtenPoint === point && writtenNormal === normal) {
        now = worst;
      } else {
        put(id, landed.point, landed.normal);
        writtenPoint = landed.point;
        writtenNormal = landed.normal;
        now = worstOf(id, turned);
      }
      observe?.(round, id, trial, way, share, worst, now, landed);
      // Off the skin a vertex could open any face, and the mesh would leave the body there.
      if (landed.landed && now > worst) [worst, best, opened] = [now, landed, true];
      // A shorter step leads no farther away from a place that holds the vertex.
      else if (landed.point.every((v, a) => v === point[a])) break;
      // Tangents to a smooth surface also intersect. Keep the midpoint
      // trial before restricting the last probe to the near side of a
      // possible fold where (point + t way - landed)·n vanishes.
      if (worst <= 0 && now <= 0 && trial === TRIES - 2) {
        const [x, y, z]: Vector = landed.normal;
        const along: number = x * way[0] + y * way[1] + z * way[2];
        if (along !== 0) {
          const offset: number = x * (landed.point[0] - point[0])
            + y * (landed.point[1] - point[1])
            + z * (landed.point[2] - point[2]);
          const edge: number = offset / along;
          if (edge > 0 && edge < share) share = edge;
        }
      }
      share /= 2;
    }
    if (writtenPoint !== best.point || writtenNormal !== best.normal) {
      put(id, best.point, best.normal);
    }
    best.accept?.();
    return opened;
  };
  /** Open faces by one vertex after the other. */
  const open = (): void => {
    for (let round: number = 0; round < ROUNDS && rounds.size; ++round) {
      let opened: boolean = false;
      // A narrow ring may need its neighbouring ring to make room. Keep
      // that ring in the same solve, but only while it borders a bad face.
      const patch = new Set(rounds);
      for (const id of rounds)
        for (let v = id; v < total; v += count) for (const face of around(v))
          for (let i = face; i < face + 3; ++i) patch.add(indices[i]! % count);
      for (const id of patch) opened = widen(id, round) || opened;
      if (!opened) break;
      rounds.clear();
      for (const id of patch) if (worstOf(id) < THIN_FACE) rounds.add(id);
    }
  };
  open();
  // What no vertex can open alone unfolds together, and the least open face of that is widened again.
  gather(left());
  if (rounds.size) {
    untangleLoftFaces({
      indices,
      positions,
      normals,
      graph,
      count,
      faces: rounds,
      formOf,
      formCached: true,
      land,
      put,
    });
    gather(left());
    open();
    for (let round = 0; round < ROUNDS; ++round) {
      const faces = left();
      if (!faces.length || !relieveLoftFaces({
        indices, count, total, faces, around, formOf, land, put,
        point: (id) => read(positions, id),
        normal: (id) => read(normals, id),
        minimum: (face) => Math.min(THIN_FACE, KEPT * (own.get(face) ?? Infinity)),
      })) break;
    }
  }
  return left().map((face) => indices[face]! % count);
}

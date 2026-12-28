import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { faceLoftCreases } from "./faceLoftCreases";
import { loftFaceMargin } from "./loftFaceMargin";

/**
 * Mend the triangles that still lie turned over by changing which vertices they join.
 *
 * A wall that thins out below a cell holds vertices from the cells on both of its
 * sides, a small share of a cell apart. No place of one vertex then lets all faces
 * around it face the surface, so laying faces out again cannot end the fold. One
 * vertex less can: it goes into a neighbor, which stays where it lies on the
 * surface, and the two faces between them go with it. Or the two faces on one side of
 * a turned triangle share the other diagonal of their quad.
 *
 * Of all such changes around a turned triangle, the one is taken that leaves the
 * fewest faces turned and, among those, the worst face the widest. It has to leave
 * fewer than before. A vertex within a share of its cell of the other one is surplus
 * and may leave as many, and where nothing else helps, so may one within the whole cell.
 * So each change takes a vertex or a turned face away and adds neither, and this comes
 * to an end. None may carry a face farther from the surface than a cell. What no change
 * mends stays as it is, and the caller tells it.
 *
 * @param mesh `normals` changes in place on creases, which have the mean of the
 *   faces around them. A vertex on a crease goes into another one there, so the edge
 *   stays. A neighbor within that share takes the crease over, and so does any other
 *   one where nothing else mends the face, which chips the edge by one side of a face.
 * @returns The triangles that are left in their order, and the vertices that no
 *   triangle uses any more.
 * @reference Hoppe, DeRose, Duchamp, McDonald and Stuetzle 1993, "Mesh Optimization": an edge that collapses
 *   or swaps keeps the kind of the surface if its two ends share no neighbors but the two across from it,
 *   and if the new edge is not there already.
 */
export function mendLoftFaces({ positions, normals, indices, creased, cells, half, measure }: {
  readonly positions: readonly number[];
  readonly normals: number[];
  readonly indices: readonly number[];
  /** Whether a vertex lies on a crease, of those below `half`, or of all. */
  readonly creased: readonly boolean[];
  /** Size of the cell of every such vertex. */
  readonly cells: readonly number[];
  /** Count of the vertices before their reflections, or null without any. Both sides then change alike. */
  readonly half: number | null;
  /** Distance of a place from the surface. */
  readonly measure: (x: number, y: number, z: number) => number;
}): { readonly indices: readonly number[]; readonly dropped: ReadonlySet<number> } {
  const dropped: Set<number> = new Set();
  const isTurned = (face: Triangle): boolean => loftFaceMargin(positions, normals, face) <= 0;
  const probe: [number, number, number] = [0, 0, 0];
  const open: number[] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    probe[0] = indices[i]!;
    probe[1] = indices[i + 1]!;
    probe[2] = indices[i + 2]!;
    if (isTurned(probe)) open.push(i / 3);
  }
  if (!open.length) return { indices, dropped };
  const faces: (Triangle | null)[] = new Array<Triangle | null>(indices.length / 3);
  for (let i: number = 0, f: number = 0; i < indices.length; i += 3, ++f)
    faces[f] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];

  const sharp: boolean[] = [...creased];
  const rings: Set<number>[] = Array.from({ length: positions.length / 3 }, () => new Set());
  faces.forEach((face, f) => {
    for (const id of face!) rings[id]!.add(f);
  });
  const own = (id: number): number => (half === null ? id : id % half);
  const across = (id: number): number => (id < half! ? id + half! : id - half!);
  const besideOf = (id: number): Set<number> => {
    const beside: Set<number> = new Set();
    for (const f of rings[id]!) for (const other of faces[f]!) if (other !== id) beside.add(other);
    return beside;
  };
  /** Exchange faces, and tell how to take that back. */
  const lay = (changes: readonly (readonly [number, Triangle | null])[]): (() => void) => {
    const set = (f: number, next: Triangle | null): void => {
      for (const id of faces[f] ?? []) rings[id]!.delete(f);
      faces[f] = next;
      for (const id of next ?? []) rings[id]!.add(f);
    };
    const before = changes.map(([f]) => [f, faces[f]!] as const);
    for (const [f, next] of changes) set(f, next);
    return () => before.forEach(([f, face]) => set(f, face));
  };
  /** Give all faces of a vertex to a neighbor. Null if that would pinch the surface. */
  const contract = (from: number, into: number): (() => void) | null => {
    const beside: Set<number> = besideOf(into);
    const shared: number[] = [...besideOf(from)].filter((id) => beside.has(id));
    const lost: number[] = [...rings[from]!].filter((f) => faces[f]!.includes(into));
    if (lost.length !== 2 || shared.length !== 2) return null;
    // Two faces on the same three corners would lie on each other, as those of a tetrahedron do.
    if ([...rings[into]!].some((f) => !faces[f]!.includes(from) && shared.every((id) => faces[f]!.includes(id)))) return null;
    return lay([...rings[from]!].map((f) => {
      const [a, b, c] = faces[f]!;
      return [f, lost.includes(f) ? null : [a === from ? into : a, b === from ? into : b, c === from ? into : c]] as const;
    }));
  };
  /** Join the two corners across an edge in place of its ends. Null if they are joined already. */
  const swap = (from: number, to: number): (() => void) | null => {
    const [one, two, more] = [...rings[from]!].filter((f) => faces[f]!.includes(to));
    if (one === undefined || two === undefined || more !== undefined) return null;
    const [left, right] = [one, two].map((f) => faces[f]!.find((id) => id !== from && id !== to)!) as [number, number];
    if (besideOf(left).has(right)) return null;
    // The face on the left runs from the one end to the other, or back.
    const ahead: boolean = faces[one]![(faces[one]!.indexOf(from) + 1) % 3] === to;
    const [a, b]: [number, number] = ahead ? [from, to] : [to, from];
    return lay([[one, [a, right, left]], [two, [b, left, right]]]);
  };
  /** Change an edge and its reflection, and tell what that does to the faces whose corners or normals it changes. */
  const attempt = (change: IChange): ITrial | null => {
    const { type, from, to } = change;
    const mirrorPairs = (a: number, b: number): [number, number][] =>
      half !== null && across(a) !== b
        ? [[a, b], [across(a), across(b)]]
        : [[a, b]];
    const blockerPairs: [number, number][] =
      type === "transfer" ? mirrorPairs(change.blocker[0], change.blocker[1]) : [];
    const targetPairs: [number, number][] = mirrorPairs(from, to);
    const pairs: [number, number][] = [...blockerPairs, ...targetPairs];
    const inherits: boolean = type === "contract" && sharp[own(from)]! && !sharp[own(to)]!;
    const around: Set<number> = new Set(
      pairs.flatMap(([a, b]) =>
        type === "transfer"
          ? [a, b, ...besideOf(a), ...besideOf(b)]
          : [a, ...besideOf(a)],
      ),
    );
    const edges: Set<number> = new Set([...around].filter((id) => sharp[own(id)] || (inherits && own(id) === own(to))));
    const affected: Set<number> = new Set([...pairs.flatMap(([a, b]) => (type === "transfer" ? [a, b] : [a])), ...edges].flatMap((id) => [...rings[id]!]));
    const count = (): number => [...affected].filter((f) => faces[f] && isTurned(faces[f]!)).length;
    const before: number = count();
    const changed: number[] = type === "transfer"
      ? [...new Set([
          ...[...rings[change.blocker[0]]!].filter((f) => faces[f]!.includes(change.blocker[1])),
          ...[...rings[from]!].filter((f) => faces[f]!.includes(to)),
        ])]
      : [...rings[from]!].filter((f) => type === "contract" || faces[f]!.includes(to));
    const undone: (() => void)[] = [];
    const undoFaces = (): void => undone.forEach((undo) => undo());
    for (const [a, b] of pairs) {
      const undo = type === "contract" ? contract(a, b) : swap(a, b);
      if (!undo) {
        undoFaces();
        return null;
      }
      undone.unshift(undo);
    }
    /** Faces that are left with other corners. Those of the reflection lie as these do. */
    const laid: number[] = changed.filter((f) => faces[f]);
    if (inherits) sharp[own(to)] = true;
    if (type === "contract") for (const [a] of pairs) edges.delete(a);
    const kept: [number, number[]][] = [...edges].map((id) => [id, normals.slice(3 * id, 3 * id + 3)]);
    // All of the contour's normals are read on the first side, and the other one reflects them.
    const first: Set<number> = new Set([...edges].map(own));
    const patch: Triangle[] = [...new Set([...first].flatMap((id) => [...rings[id]!]))].map((f) => faces[f]!);
    faceLoftCreases({ positions, normals, faces: patch, creased: sharp, vertices: first });
    if (half !== null)
      for (const id of first)
        for (let a: number = 0; a < 3; ++a) normals[3 * (id + half) + a] = (a ? 1 : -1) * normals[3 * id + a]!;
    let least: number = Infinity;
    for (const f of affected)
      if (faces[f]) least = Math.min(least, loftFaceMargin(positions, normals, faces[f]!));
    return {
      gain: before - count(),
      least,
      affected,
      strays: () => laid.some((f) => {
        const [a, b, c] = faces[f]!;
        const [x, y, z] = [0, 1, 2].map((k) => (positions[3 * a + k]! + positions[3 * b + k]! + positions[3 * c + k]!) / 3) as [number, number, number];
        return Math.abs(measure(x, y, z)) > STRAY * Math.min(cells[own(a)]!, cells[own(b)]!, cells[own(c)]!);
      }),
      undo: () => {
        undoFaces();
        if (inherits) sharp[own(to)] = false;
        for (const [id, normal] of kept) normal.forEach((v, a) => (normals[3 * id + a] = v));
      },
    };
  };
  /** How far a vertex lies from another one, in its cells. */
  const measureApart = (from: number, into: number): number => {
    const a: number = 3 * from;
    const b: number = 3 * into;
    return hypotBinary64(
      positions[a]! - positions[b]!,
      positions[a + 1]! - positions[b + 1]!,
      positions[a + 2]! - positions[b + 2]!,
    ) / cells[own(from)]!;
  };

  for (let head: number = 0; head < open.length; ++head) {
    const f: number = open[head]!;
    const face: Triangle | null = faces[f]!;
    if (!face || !isTurned(face)) continue;
    let best: { readonly change: IChange; readonly gain: number; readonly least: number } | null = null;
    const weigh = (change: IChange, needed: number): void => {
      const trial: ITrial | null = attempt(change);
      if (!trial) return;
      const { gain, least } = trial;
      if (gain >= needed && (!best || gain > best.gain || (gain === best.gain && least > best.least)) && !trial.strays())
        best = { change, gain, least };
      trial.undo();
    };
    const beside: IChange[] = [];
    const chipping: IChange[] = [];
    face.forEach((from, i) => {
      for (const to of besideOf(from)) {
        // A pair across the plane of reflection would leave a vertex without its partner.
        if (half !== null && from < half !== to < half) continue;
        const apart: number = measureApart(from, to);
        const surplus: boolean = apart < SURPLUS;
        const change: IChange = { type: "contract", from, to };
        if (apart < 1) beside.push(change);
        if (surplus || !sharp[own(from)] || sharp[own(to)]) weigh(change, surplus ? 0 : 1);
        else chipping.push(change);
      }
      const edgeTo: number = face[(i + 1) % 3]!;
      weigh({ type: "swap", from, to: edgeTo }, 1);
      // If direct swap was blocked solely because the opposite vertices already share a
      // swappable diagonal on a sound neighbor quad, try transferring that diagonal atomically.
      const sharedFaces: number[] = [...rings[from]!].filter((tri) => faces[tri]!.includes(edgeTo));
      if (sharedFaces.length === 2) {
        const left: number = faces[sharedFaces[0]!]!.find((id) => id !== from && id !== edgeTo)!;
        const right: number = faces[sharedFaces[1]!]!.find((id) => id !== from && id !== edgeTo)!;
        if (besideOf(left).has(right))
          weigh({ type: "transfer", from, to: edgeTo, blocker: [left, right] }, 1);
      }
    });
    if (!best) for (const change of chipping) weigh(change, 1);
    if (!best) for (const change of beside) weigh(change, 0);
    if (!best) continue;
    const { change } = best as { readonly change: IChange };
    const { affected } = attempt(change)!;
    if (change.type === "contract") for (const id of half === null ? [change.from] : [change.from, across(change.from)]) dropped.add(id);
    for (const other of affected) if (faces[other] && isTurned(faces[other]!)) open.push(other);
  }
  return { indices: faces.flatMap((face) => face ?? []), dropped };
}

/** Share of its cell within which a vertex beside another one is surplus. ESTIMATE: a cell shows no detail that is a quarter as wide. */
const SURPLUS: number = 0.25;

/** Share of its smallest cell by which the middle of a face that is laid anew may leave the surface. A cell is what the contour resolves. */
const STRAY: number = 1;

type Triangle = readonly [number, number, number];

/** A vertex that goes into a neighbor, an edge swap, or a diagonal transfer from a blocking edge. */
type IChange =
  | { readonly type: "contract" | "swap"; readonly from: number; readonly to: number }
  | {
      readonly type: "transfer";
      readonly from: number;
      readonly to: number;
      readonly blocker: readonly [number, number];
    };

/** What a change does: how many turned faces less there are, the least margin of a face that is left, and where. */
interface ITrial {
  readonly gain: number;
  readonly least: number;
  readonly affected: ReadonlySet<number>;
  /** Whether a face that it lays anew leaves the surface too far. */
  readonly strays: () => boolean;
  readonly undo: () => void;
}

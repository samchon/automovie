import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { prepareMeshSelfContact } from "../mesh-crossing/prepareMeshSelfContact";
import { weldMeshVertices } from "../mesh-topology/physicalMeshPartition/weldMeshVertices";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftMesh } from "./ILoftMesh";
import { leaveLoftFrame } from "./leaveLoftFrame";
import { turnLoftFrame } from "./turnLoftFrame";

/** Longest edge of a flat face over the detail, as wide as the cells of a contour grow. */
const FLAT: number = 4;

/** Cosine of the turn along an edge beyond which it is no longer than one detail, as in a contour. */
const BENT: number = cosBinary64(10 * DEG2RAD);

/** Even a short chord of a smooth section must respect the drawn twenty-degree limit. */
const SHORT: number = cosBinary64(20 * DEG2RAD);

/**
 * Mesh a part that joins nothing from its own samples, which lie on the loft and
 * know their normals and charts already.
 *
 * The mesh keeps the fewest rings, and the fewest samples round all of them, that
 * hold the bend of the skin.
 *
 * @returns Null where these faces bound no body by themselves: an edge that does not
 *   join two faces, a face turned over against the skin, or faces that cross. The
 *   surface of such a part has to be contoured.
 */
export function meshLoftGrid(
  { name, solid, frame }: ILoftComposition.IPart,
): ILoftMesh | null {
  const { positions: samples, normals: directions, charts: places, detail } = solid;
  // Within a single cell a grid has no resolved interior. Leave it to the contour.
  const { bounds } = solid;
  if (
    hypotBinary64(bounds[3]! - bounds[0]!, bounds[4]! - bounds[1]!, bounds[5]! - bounds[2]!) <=
    detail
  )
    return null;
  const open: boolean = solid.period === 0;
  const last: number = samples.length / 3 - 1;
  // The samples of a ring share their place along the part.
  const first: number = open ? 1 : 0;
  let wide: number = 1;
  while (places[2 * (first + wide)] === places[2 * first]) ++wide;
  const rings: number = (open ? last - 1 : last + 1) / wide;
  /** Sample of a ring. Before the first ring and after the last one lies a tip. */
  const at = (r: number, c: number): number => {
    if (!open) return (r % rings) * wide + c % wide;
    return r < 0 ? 0 : r >= rings ? last : 1 + r * wide + c % wide;
  };
  const holds = (a: number, b: number): boolean => {
    const [i, j]: [number, number] = [3 * a, 3 * b];
    const length: number = hypotBinary64(
      samples[i]! - samples[j]!,
      samples[i + 1]! - samples[j + 1]!,
      samples[i + 2]! - samples[j + 2]!,
    );
    if (length === 0) return true;
    return length <= FLAT * detail && (length <= detail ? SHORT : BENT) <= directions[i]! * directions[j]!
      + directions[i +
        1]! * directions[j +
        1]! + directions[i +
        2]! * directions[j +
        2]!;
  };
  // A wall can bow both ways and have parallel normals at its ends.
  const follows = (
    from: number,
    to: number,
    sample: (k: number) => number,
  ): boolean => {
    const a = sample(from), b = sample(to);
    if (!holds(a, b)) return false;
    const i = 3 * a, j = 3 * b;
    const dx = samples[j]! -
      samples[i]!, dy = samples[j +
      1]! -
      samples[i +
      1]!, dz = samples[j +
      2]! -
      samples[i +
      2]!;
    const square = dx * dx + dy * dy + dz * dz;
    for (let k = from + 1; k < to; ++k) {
      const o = 3 * sample(k);
      const x = samples[o]! -
        samples[i]!, y = samples[o +
        1]! -
        samples[i +
        1]!, z = samples[o +
        2]! -
        samples[i +
        2]!;
      const t = square === 0
        ? 0
        : Math.min(1, Math.max(0, (dx * x + dy * y + dz * z) / square));
      if (hypotBinary64(x - t * dx, y - t * dy, z - t * dz) > detail)
        return false;
    }
    return true;
  };
  const alike = (a: number, b: number): boolean =>
    [0, 1, 2].every((k) => samples[3 * a + k] === samples[3 * b + k]);
  const every = (count: number, test: (k: number) => boolean): boolean => {
    for (let k: number = 0; k < count; ++k) if (!test(k)) return false;
    return true;
  };
  const rows: number[] = pick(open ? -1 : 0, rings, (r, next) =>
    every(wide, (c) => follows(r, next, (k) => at(k, c))),
  );
  if (open) rows.shift();
  // No edge runs past a corner, where two columns meet, or past a point that all rings share.
  const sharp: boolean[] = Array.from({ length: wide }, (_, c) =>
    every(rings, (r) => alike(at(r, c), at(r, c + 1))) || every(rings, (r) => alike(at(r, c), at(r, c + wide - 1)))
    || every(rings, (r) => alike(at(0, c), at(r, c))));
  const columns: number[] = pick(0, wide, (c, next) =>
    !sharp[next - 1] && every(rings, (r) => follows(c, next, (k) => at(r, k))));

  // A part no larger than one detail keeps too little to bound a body.
  if (rows.length === 0 || columns.length < 3) return null;

  const kept: number[] = rows.flatMap((r) => columns.map((c) => at(r, c)));
  if (open) kept.push(0, last);
  // Both sides of a corner, and the points that all sketches of a ring share, are one vertex.
  const { vertices } = weldMeshVertices(
    kept.flatMap((id) => [
      samples[3 * id]!,
      samples[3 * id + 1]!,
      samples[3 * id + 2]!,
    ]),
    true,
  );
  const [long, round]: [number, number] = [rows.length, columns.length];
  const cell = (r: number, c: number): number => vertices[(r %
    long) * round +
    c % round]!;
  const faces: [number, number, number][] = [];
  for (let c: number = 0; c < round; ++c) {
    if (open) faces.push(
      [vertices[long * round]!, cell(0, c + 1), cell(0, c)],
      [vertices[long * round + 1]!, cell(long - 1, c), cell(long - 1, c + 1)],
    );
    for (let r: number = 1; r < long + (open ? 0 : 1); ++r) faces.push(
      [cell(r - 1, c), cell(r - 1, c + 1), cell(r, c + 1)],
      [cell(r - 1, c), cell(r, c + 1), cell(r, c)],
    );
  }
  // Points that meet span no face, and a point without a face is no vertex.
  const numbers: Map<number, number> = new Map();
  const spanned = faces.filter(([a, b, c]) => a !== b && b !== c && c !== a).map((
    face,
  ) => face.map((
    point,
  ) => {
    const known: number = numbers.get(point) ?? numbers.size;
    numbers.set(point, known);
    return known;
  }) as [number, number, number]);
  const count: number = numbers.size;
  const positions: Float64Array = new Float64Array(3 * count);
  const normals: Float64Array = new Float64Array(3 * count);
  const charts: Float64Array = new Float64Array(2 * count);
  kept.forEach((from, k) => {
    const id: number | undefined = numbers.get(vertices[k]!);
    if (id === undefined) return;
    for (let a: number = 0; a < 3; ++a) {
      positions[3 * id + a] = samples[3 * from + a]!;
      normals[3 * id + a]! += directions[3 * from + a]!;
    }
    charts[2 * id] = places[2 * from]!;
    charts[2 * id + 1] = places[2 * from + 1]!;
  });
  // Sketches may turn either way about their line.
  const facing: number[] = spanned.map((face) =>
    faceLoft(positions, normals, face),
  );
  const inward: boolean = facing.reduce((sum, value) => sum + value, 0) < 0;
  if (facing.some((value) => (inward ? -value : value) <= 0)) return null;
  const reflected: boolean = frame !== null && isReflected(frame.axes);
  const indices: number[] = spanned.flatMap(([a, b, c]) => (inward !== reflected
    ? [a, c, b]
    : [a, b, c]));
  if (!closes(indices, count)) return null;
  for (let i: number = 0; i < positions.length; i += 3) {
    const size: number = hypotBinary64(normals[i]!, normals[i + 1]!, normals[i + 2]!) ||
      1;
    positions.set(
      leaveLoftFrame(frame, positions[i]!, positions[i + 1]!, positions[i + 2]!),
      i,
    );
    normals.set(
      turnLoftFrame(
        frame,
        normals[i]! / size,
        normals[i + 1]! / size,
        normals[i + 2]! / size,
      ),
      i,
    );
  }
  const { crossings } = prepareMeshSelfContact({
    positions: [...positions], normals: null, uvs: null, indices, skin: null,
  })(positions);
  if (crossings.length > 0) return null;
  return {
    positions,
    normals,
    charts,
    indices: Uint32Array.from(indices),
    owners: new Int32Array(count),
    partners: null,
    parts: [name],
    turned: { count: 0, at: null },
    crumbs: { count: 0, at: null },
    contour: {
      clearRunsFound: 0,
      clearRunsSpliced: 0,
      cellsSkipped: 0,
      restarts: [],
    },
  };
}

/**
 * Keep the fewest places in order, from the first one up to but without the end, so
 * that each reaches the next kept one. The end is the first place again or a tip.
 */
function pick(
  first: number,
  end: number,
  reaches: (from: number, to: number) => boolean,
): number[] {
  const kept: number[] = [first];
  let from: number = first;
  for (let to: number = first + 2; to <= end; ++to) {
    if (reaches(from, to)) continue;
    from = to - 1;
    kept.push(from);
  }
  return kept;
}

/** How far a face looks along the normals of its corners. */
function faceLoft(
  positions: Float64Array,
  normals: Float64Array,
  [a, b, c]: readonly [number, number, number],
): number {
  let facing: number = 0;
  for (let k: number = 0; k < 3; ++k) {
    const [i, j]: [number, number] = [(k + 1) % 3, (k + 2) % 3];
    const from = (id: number, axis: number): number => positions[3 * id +
      axis]! -
      positions[3 * a +
      axis]!;
    facing += (from(b, i) * from(c, j) - from(b, j) * from(c, i))
      * (normals[3 * a + k]! + normals[3 * b + k]! + normals[3 * c + k]!);
  }
  return facing;
}

function isReflected(
  [p, q, r]: readonly (readonly [number, number, number])[],
): boolean {
  return p![0] * (q![1] * r![2] -
    q![2] * r![1]) - p![1] * (q![0] * r![2] -
    q![2] * r![0])
    + p![2] * (q![0] * r![1] - q![1] * r![0]) < 0;
}

/** Whether every edge joins two faces that run opposite ways along it. */
function closes(indices: readonly number[], count: number): boolean {
  const edges: Set<number> = new Set();
  for (let k: number = 0; k < indices.length; ++k) {
    const next: number = k % 3 === 2 ? k - 2 : k + 1;
    edges.add(indices[k]! * count + indices[next]!);
  }
  if (edges.size !== indices.length) return false;
  for (const edge of edges)
    if (!edges.has(edge % count * count + Math.floor(edge / count)))
      return false;
  return true;
}

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { prepareMeshSelfContact } from "../mesh-crossing/prepareMeshSelfContact";
import { weldMeshVertices } from "../mesh-topology/physicalMeshPartition/weldMeshVertices";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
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
 * hold the bend of the skin. Every sample that goes stays within a detail of the edge or
 * of a face of the cell that replaces it.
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
  const spans = (r: number, next: number): boolean => every(wide, (c) => follows(r, next, (k) => at(k, c)));
  const chosen: number[] = pick(open ? -1 : 0, rings, spans);
  // No edge runs past a corner, where two columns meet, or past a point that all rings share.
  const sharp: boolean[] = Array.from({ length: wide }, (_, c) =>
    every(rings, (r) => alike(at(r, c), at(r, c + 1))) || every(rings, (r) => alike(at(r, c), at(r, c + wide - 1)))
    || every(rings, (r) => alike(at(0, c), at(r, c))));
  const columns: number[] = pick(0, wide, (c, next) =>
    !sharp[next - 1] && every(rings, (r) => follows(c, next, (k) => at(r, k))));
  // The chords hold the samples on the borders of a cell. Those inside it are measured against its two faces,
  // because a twisted cell can leave them although every chord holds.
  const weights: Float64Array = new Float64Array(3);
  const apart = (o: number, a: number, b: number, c: number): number => closestPointOnTriangle(
    samples[o]!, samples[o + 1]!, samples[o + 2]!, samples[a]!, samples[a + 1]!, samples[a + 2]!,
    samples[b]!, samples[b + 1]!, samples[b + 2]!, samples[c]!, samples[c + 1]!, samples[c + 2]!, weights,
  );
  const covers = (r: number, next: number): boolean => every(columns.length, (i) => {
    const [c, beside]: [number, number] = [columns[i]!, columns[i + 1] ?? wide];
    const [p00, p01, p11, p10]: [number, number, number, number] =
      [3 * at(r, c), 3 * at(r, beside), 3 * at(next, beside), 3 * at(next, c)];
    for (let k: number = r + 1; k < next; ++k) for (let j: number = c + 1; j < beside; ++j) {
      const o: number = 3 * at(k, j);
      if (Math.min(apart(o, p00, p01, p11), apart(o, p00, p11, p10)) > detail * detail) return false;
    }
    return true;
  });
  const rows: number[] = [];
  /** Keep the first ring of a span, and halve the span until its faces hold every sample. */
  const settle = (r: number, next: number, held: boolean): void => {
    if (next - r === 1 || (held || spans(r, next)) && covers(r, next)) {
      rows.push(r);
      return;
    }
    const middle: number = (r + next) >> 1;
    settle(r, middle, false);
    settle(middle, next, false);
  };
  chosen.forEach((r, i) => settle(r, chosen[i + 1] ?? rings, true));
  if (open) rows.shift();

  // A part no larger than one detail keeps too little to bound a body.
  if (rows.length === 0 || columns.length < 3) return null;

  const long: number = rows.length;
  const round: number = columns.length;
  const keptCount: number = long * round + (open ? 2 : 0);
  const kept: Int32Array = new Int32Array(keptCount);
  const keptCoords: Float64Array = new Float64Array(3 * keptCount);
  let kWrite: number = 0;
  for (let ri: number = 0; ri < long; ++ri) {
    const r: number = rows[ri]!;
    for (let ci: number = 0; ci < round; ++ci) {
      const id: number = at(r, columns[ci]!);
      kept[kWrite] = id;
      const so: number = 3 * id;
      const doff: number = 3 * kWrite;
      keptCoords[doff] = samples[so]!;
      keptCoords[doff + 1] = samples[so + 1]!;
      keptCoords[doff + 2] = samples[so + 2]!;
      ++kWrite;
    }
  }
  if (open) {
    kept[kWrite] = 0;
    keptCoords[3 * kWrite] = samples[0]!;
    keptCoords[3 * kWrite + 1] = samples[1]!;
    keptCoords[3 * kWrite + 2] = samples[2]!;
    ++kWrite;
    kept[kWrite] = last;
    const lo: number = 3 * last;
    keptCoords[3 * kWrite] = samples[lo]!;
    keptCoords[3 * kWrite + 1] = samples[lo + 1]!;
    keptCoords[3 * kWrite + 2] = samples[lo + 2]!;
  }
  // Both sides of a corner, and the points that all sketches of a ring share, are one vertex.
  const { vertices } = weldMeshVertices(keptCoords, true);
  const cell = (r: number, c: number): number => vertices[(r %
    long) * round +
    c % round]!;
  const maxFaces: number = round * ((open ? 2 : 0) + 2 * (long + (open ? -1 : 0)));
  const spanned: Uint32Array = new Uint32Array(3 * maxFaces);
  const numbers: Int32Array = new Int32Array(keptCount).fill(-1);
  let count: number = 0;
  let triWrite: number = 0;
  const emitTri = (a: number, b: number, c: number): void => {
    if (a === b || b === c || c === a) return;
    let ia: number = numbers[a]!;
    if (ia < 0) {
      ia = count++;
      numbers[a] = ia;
    }
    let ib: number = numbers[b]!;
    if (ib < 0) {
      ib = count++;
      numbers[b] = ib;
    }
    let ic: number = numbers[c]!;
    if (ic < 0) {
      ic = count++;
      numbers[c] = ic;
    }
    spanned[triWrite++] = ia;
    spanned[triWrite++] = ib;
    spanned[triWrite++] = ic;
  };
  for (let c: number = 0; c < round; ++c) {
    if (open) {
      emitTri(vertices[long * round]!, cell(0, c + 1), cell(0, c));
      emitTri(vertices[long * round + 1]!, cell(long - 1, c), cell(long - 1, c + 1));
    }
    for (let r: number = 1; r < long + (open ? 0 : 1); ++r) {
      const p00: number = cell(r - 1, c);
      const p01: number = cell(r - 1, c + 1);
      const p11: number = cell(r, c + 1);
      const p10: number = cell(r, c);
      emitTri(p00, p01, p11);
      emitTri(p00, p11, p10);
    }
  }
  const positions: Float64Array = new Float64Array(3 * count);
  const normals: Float64Array = new Float64Array(3 * count);
  const charts: Float64Array = new Float64Array(2 * count);
  for (let k: number = 0; k < keptCount; ++k) {
    const id: number = numbers[vertices[k]!]!;
    if (id < 0) continue;
    const from: number = kept[k]!;
    const so: number = 3 * from;
    const doff: number = 3 * id;
    positions[doff] = samples[so]!;
    positions[doff + 1] = samples[so + 1]!;
    positions[doff + 2] = samples[so + 2]!;
    normals[doff] = normals[doff]! + directions[so]!;
    normals[doff + 1] = normals[doff + 1]! + directions[so + 1]!;
    normals[doff + 2] = normals[doff + 2]! + directions[so + 2]!;
    charts[2 * id] = places[2 * from]!;
    charts[2 * id + 1] = places[2 * from + 1]!;
  }
  // Sketches may turn either way about their line.
  const triCount: number = triWrite / 3;
  const facing: Float64Array = new Float64Array(triCount);
  let facingSum: number = 0;
  for (let t: number = 0; t < triCount; ++t) {
    const off: number = 3 * t;
    const f: number = faceLoft(
      positions,
      normals,
      spanned[off]!,
      spanned[off + 1]!,
      spanned[off + 2]!,
    );
    facing[t] = f;
    facingSum += f;
  }
  const inward: boolean = facingSum < 0;
  for (let t: number = 0; t < triCount; ++t) {
    if ((inward ? -facing[t]! : facing[t]!) <= 0) return null;
  }
  const reflected: boolean = frame !== null && isReflected(frame.axes);
  const indices: Uint32Array = spanned.subarray(0, triWrite);
  if (inward !== reflected) {
    for (let k: number = 0; k < triWrite; k += 3) {
      const tmp: number = indices[k + 1]!;
      indices[k + 1] = indices[k + 2]!;
      indices[k + 2] = tmp;
    }
  }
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
    positions: Array.from(positions), normals: null, uvs: null, indices: Array.from(indices), skin: null,
  })(positions, undefined, true);
  // One crossing is enough to leave the part to the contour.
  if (crossings.length > 0) return null;
  return {
    positions,
    normals,
    charts,
    indices: indices.length === spanned.length ? spanned : indices.slice(),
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
  a: number,
  b: number,
  c: number,
): number {
  const oa: number = 3 * a;
  const ob: number = 3 * b;
  const oc: number = 3 * c;
  const ux: number = positions[ob]! - positions[oa]!;
  const uy: number = positions[ob + 1]! - positions[oa + 1]!;
  const uz: number = positions[ob + 2]! - positions[oa + 2]!;
  const vx: number = positions[oc]! - positions[oa]!;
  const vy: number = positions[oc + 1]! - positions[oa + 1]!;
  const vz: number = positions[oc + 2]! - positions[oa + 2]!;
  return (
    (uy * vz - uz * vy) * (normals[oa]! + normals[ob]! + normals[oc]!) +
    (uz * vx - ux * vz) * (normals[oa + 1]! + normals[ob + 1]! + normals[oc + 1]!) +
    (ux * vy - uy * vx) * (normals[oa + 2]! + normals[ob + 2]! + normals[oc + 2]!)
  );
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
function closes(indices: ArrayLike<number>, count: number): boolean {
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

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { prepareFacetSupport } from "./prepareFacetSupport";

/**
 * Separate two cores that touch or overlap, over every facet of their
 * Minkowski difference.
 *
 * A facet's normal is a face normal of either core, or the cross product of an
 * edge of each whose normal arcs cross on the Gauss map (Gregorius, The
 * Separating Axis Test between Convex Polyhedra, GDC 2013). The facet of the
 * greatest separation is the shortest way out. The search is finite and needs
 * no convergence test. A face wins a tie against an edge pair.
 *
 * Reads `work.relative` and writes `work.found`.
 *
 * @param margin Metres by which a way out may be longer than the shortest and still be
 *   listed in `work.ways`. The list may hold longer ones too.
 */
export function separateByFacets(
  a: ISeparationCore,
  b: ISeparationCore,
  work: ISeparationWorkspace,
  margin: number,
  alignedExtrusions: boolean,
): void {
  const m: Float64Array = work.relative;
  const tx: number = m[9]!, ty: number = m[10]!, tz: number = m[11]!;
  const { found, ways, behind: [behindA, behindB], edges: [own, other] } = work;
  ways.length = 0;
  let best: number = -Infinity;
  // The normal from A to B, and A's point.
  let bx: number = 0, by: number = 0, bz: number = 0;
  let px: number = 0, py: number = 0, pz: number = 0;
  const supportB = indexed(b, a.faces.length / 4, work);
  const supportA = indexed(a, b.faces.length / 4, work);

  for (let f: number = 0; f < a.faces.length; f += 4) {
    const nx: number = a.faces[f]!, ny: number = a.faces[f +
      1]!, nz: number = a.faces[f +
      2]!;
    const lx: number = m[0]! * nx + m[3]! * ny + m[6]! * nz;
    const ly: number = m[1]! * nx + m[4]! * ny + m[7]! * nz;
    const lz: number = m[2]! * nx + m[5]! * ny + m[8]! * nz;
    const at: number = 3 * (supportB ? supportB(-lx, -ly, -lz) : furthest(b, -lx, -ly, -lz));
    const x: number = b.vertices[at]!, y: number = b.vertices[at +
      1]!, z: number = b.vertices[at +
      2]!;
    const gx: number = m[0]! * x + m[1]! * y + m[2]! * z + tx;
    const gy: number = m[3]! * x + m[4]! * y + m[5]! * z + ty;
    const gz: number = m[6]! * x + m[7]! * y + m[8]! * z + tz;
    // Cancel the face height against the projected support without
    // rounding a small translation into the vertex first.
    const gap: number = translatedDifference(a.faces[f + 3]!, lx * x + ly * y + lz * z, nx * tx + ny * ty + nz * tz);
    behindA[f] =
      -gap;
    behindA[f +
      1] =
      gx;
    behindA[f +
      2] =
      gy;
    behindA[f +
      3] =
      gz;
    if (gap >= best - margin) ways.push(gap, nx, ny, nz);
    if (gap <= best) continue;
    best = gap;
    bx = nx;
    by = ny;
    bz = nz;
    px = gx - gap * nx;
    py = gy - gap * ny;
    pz = gz - gap * nz;
  }
  for (let f: number = 0; f < b.faces.length; f += 4) {
    const lx: number = b.faces[f]!, ly: number = b.faces[f +
      1]!, lz: number = b.faces[f +
      2]!;
    const nx: number = m[0]! * lx + m[1]! * ly + m[2]! * lz;
    const ny: number = m[3]! * lx + m[4]! * ly + m[5]! * lz;
    const nz: number = m[6]! * lx + m[7]! * ly + m[8]! * lz;
    const at: number = 3 * (supportA ? supportA(-nx, -ny, -nz) : furthest(a, -nx, -ny, -nz));
    const x: number = a.vertices[at]!, y: number = a.vertices[at +
      1]!, z: number = a.vertices[at +
      2]!;
    const gap: number = translatedDifference(b.faces[f + 3]!, nx * x + ny * y + nz * z, -(nx * tx + ny * ty + nz * tz));
    behindB[f] = -gap;
    behindB[f + 1] = m[0]! * (x - tx) + m[3]! * (y - ty) + m[6]! * (z - tz);
    behindB[f + 2] = m[1]! * (x - tx) + m[4]! * (y - ty) + m[7]! * (z - tz);
    behindB[f + 3] = m[2]! * (x - tx) + m[5]! * (y - ty) + m[8]! * (z - tz);
    if (gap >= best - margin) ways.push(gap, -nx, -ny, -nz);
    if (gap <= best) continue;
    best = gap;
    bx = -nx;
    by = -ny;
    bz = -nz;
    px = x;
    py = y;
    pz = z;
  }

  const wireA: boolean = a.count === 2, wireB: boolean = b.count === 2;
  // Roundoff tells an edge pair that lies in a face from the face itself.
  const slack: number = Math.max(a.tolerance, b.tolerance);
  // With matching parent and solid turns the difference is itself the
  // planar polygon difference times an interval. Its cap and side normals
  // have all been tested, including when the common axis is oblique.
  const facesOnly = alignedExtrusions && sameRotation(a.turns, b.turns);
  const sizeA: number = facesOnly ? 0 : keepEdges(a, behindA, margin - best, own);
  const sizeB: number = facesOnly ? 0 : keepEdges(b, behindB, margin - best, other);
  for (let j: number = 0; j < sizeB; j += 15)
    for (let k: number = 0; k < 15; k += 3) {
      const x: number = other[j +
        k]!, y: number = other[j +
        k +
        1]!, z: number = other[j +
        k +
        2]!;
      const shift: number = k === 0 ? 1 : 0;
      other[j + k] = m[0]! * x + m[1]! * y + m[2]! * z + shift * tx;
      other[j + k + 1] = m[3]! * x + m[4]! * y + m[5]! * z + shift * ty;
      other[j + k + 2] = m[6]! * x + m[7]! * y + m[8]! * z + shift * tz;
    }
  // An edge must cross both incident face planes of its partner.
  // For each possible set of nonzero coordinates of an A edge, collect
  // the coordinates that any surviving B direction can have. Disjoint
  // coordinates prove a zero dot product, with no angular tolerance.
  const possible = sizeA >= 15 * 16 && sizeB >= 15 * 16 ? new Uint8Array(8) : null;
  if (possible)
    for (let j = 0; j < sizeB; j += 15) {
      const first = mask(other, j + 6), second = mask(other, j + 9);
      const direction = mask(other, j + 3);
      for (let axes = 1; axes < 8; ++axes)
        if ((axes & first) && (axes & second)) possible[axes]! |= direction;
    }
  for (let i: number = 0; i < sizeA; i += 15) {
    if (possible) {
      const axes = possible[mask(own, i + 3)]!;
      if (!(axes & mask(own, i + 6)) || !(axes & mask(own, i + 9))) continue;
    }
    const ex: number = own[i +
      3]!, ey: number = own[i +
      4]!, ez: number = own[i +
      5]!;
    for (let j: number = 0; j < sizeB; j += 15) {
      if (!wireB && (other[j +
        6]! * ex +
        other[j +
        7]! * ey +
        other[j +
        8]! * ez) *
        (other[j +
          9]! * ex +
          other[j +
          10]! * ey +
          other[j +
          11]! * ez) >= 0) continue;
      const fx: number = other[j +
        3]!, fy: number = other[j +
        4]!, fz: number = other[j +
        5]!;
      if (!wireA && (own[i + 6]! * fx + own[i + 7]! * fy + own[i + 8]! * fz) *
        (own[i +
          9]! * fx +
          own[i +
          10]! * fy +
          own[i +
          11]! * fz) >= 0) continue;
      const cx: number = ey * fz -
        ez * fy, cy: number = ez * fx -
        ex * fz, cz: number = ex * fy -
        ey * fx;
      const square: number = cx * cx + cy * cy + cz * cz;
      if (square === 0) continue;
      const dx: number = other[j]! -
        own[i]!, dy: number = other[j +
        1]! -
        own[i +
        1]!, dz: number = other[j +
        2]! -
        own[i +
        2]!;
      const along: number = cx * dx + cy * dy + cz * dz;
      // The two great circles meet twice. The normal lies in A's arc and its
      // opposite in B's.
      let sign: number = along < 0 ? -1 : 1;
      if (!wireA)
        sign =
          cx * own[i + 12]! + cy * own[i + 13]! + cz * own[i + 14]! > 0 ? 1 : -1;
      if (!wireB) {
        const faced: number = cx * other[j + 12]! + cy * other[j + 13]! + cz * other[j + 14]! < 0
          ? 1
          : -1;
        if (wireA) sign = faced;
        else if (sign !== faced) continue;
      }
      const length: number = sign * Math.sqrt(square);
      if (along / length <= best + slack - margin) continue;
      const nx: number = cx /
        length, ny: number = cy /
        length, nz: number = cz /
        length;
      // Nearly parallel edges leave the normal to roundoff. Reading the
      // supports keeps the gap true for whatever direction came out.
      const gap: number = support(a, b, m, nx, ny, nz);
      if (gap >= best - margin) ways.push(gap, nx, ny, nz);
      if (gap <= best + slack) continue;
      best = gap;
      bx = nx;
      by = ny;
      bz = nz;
      const share: number = (dx * (fy * cz -
        fz * cy) +
        dy * (fz * cx -
        fx * cz) +
        dz * (fx * cy -
        fy * cx)) /
        square;
      px =
        own[i]! + share * ex;
      py =
        own[i +
        1]! + share * ey;
      pz =
        own[i +
        2]! + share * ez;
    }
  }

  if (best === -Infinity) {
    // Points and segments that meet in a point or on one line. Every
    // direction across the line is as short, so take the one across its
    // smallest coordinate.
    const wire: Float64Array = wireA ? own : other;
    const has: boolean = wireA || wireB;
    const ex: number = has ? wire[3]! : 0, ey: number = has ? wire[4]! : 0, ez: number = has ? wire[5]! : 1;
    const ax: number = Math.abs(ex), ay: number = Math.abs(ey), az: number = Math.abs(ez);
    if (ay <= ax && ay <= az) {
      bx = -ez;
      bz = ex;
    } else if (ax <= az) {
      by = ez;
      bz = -ey;
    } else {
      bx = ey;
      by = -ex;
    }
    const length: number = hypotBinary64(bx, by, bz);
    bx /= length;
    by /= length;
    bz /= length;
    best = support(a, b, m, bx, by, bz);
    if (a.count === 1) {
      px =
      a.vertices[0]!;
      py =
      a.vertices[1]!;
      pz =
      a.vertices[2]!;
    } else {
      const x: number = b.vertices[0]!, y: number = b.vertices[1]!, z: number = b.vertices[2]!;
      px = m[0]! * x + m[1]! * y + m[2]! * z + tx - best * bx;
      py = m[3]! * x + m[4]! * y + m[5]! * z + ty - best * by;
      pz = m[6]! * x + m[7]! * y + m[8]! * z + tz - best * bz;
    }
  }
  found[0] = bx;
  found[1] = by;
  found[2] = bz;
  found[3] = best;
  found[4] = px;
  found[5] = py;
  found[6] = pz;
}

/**
 * Copy the edges whose normal arc can hold a facet shallower than a depth.
 *
 * Along the arc of an edge the depth is at least `n . (e - v)` for the edge's
 * point `e` and any vertex `v` of the other core. While both its ends are
 * positive, that cosine is least at one of them. The vertices furthest behind
 * the two faces beside the edge give two such bounds, and the greater holds.
 *
 * @returns How many numbers were written.
 */
function keepEdges(
  core: ISeparationCore,
  behind: Float64Array,
  depth: number,
  out: Float64Array,
): number {
  const { edges, sides, faces } = core;
  const limit: number = Math.max(depth, 0);
  let size: number = 0;
  for (let i: number = 0, s: number = 0; i < edges.length; i += 15, s += 2) {
    const f: number = 4 * sides[s]!, g: number = 4 * sides[s + 1]!;
    if (f >= 0 && g >= 0) {
      const second: number = faces[g +
        3]! -
        faces[g]! * behind[f +
        1]! -
        faces[g +
        1]! * behind[f +
        2]! -
        faces[g +
        2]! * behind[f +
        3]!;
      const first: number = faces[f +
        3]! -
        faces[f]! * behind[g +
        1]! -
        faces[f +
        1]! * behind[g +
        2]! -
        faces[f +
        2]! * behind[g +
        3]!;
      if (
        Math.max(Math.min(behind[f]!, second), Math.min(behind[g]!, first)) >=
        limit
      )
        continue;
    }
    for (let k: number = 0; k < 15; ++k) out[size++] = edges[i + k]!;
  }
  return size;
}

/** The gap between the supports of two cores along a direction in A's frame. */
function support(
  a: ISeparationCore,
  b: ISeparationCore,
  m: Float64Array,
  x: number,
  y: number,
  z: number,
): number {
  const m0: number = m[0]!, m1: number = m[1]!, m2: number = m[2]!;
  const m3: number = m[3]!, m4: number = m[4]!, m5: number = m[5]!;
  const m6: number = m[6]!, m7: number = m[7]!, m8: number = m[8]!;
  const tx: number = m[9]!, ty: number = m[10]!, tz: number = m[11]!;
  if (a.count <= 2 && b.count <= 2) {
    // Evaluate min_{i, j} n . ((R b_j + t) - a_i) directly in A's frame so rotated large offsets
    // cancel componentwise and exact ties on orthogonal directions never pick a drifted endpoint.
    let least: number = Infinity;
    for (let i: number = 0; i < 3 * a.count; i += 3) {
      const ax: number = a.vertices[i]!;
      const ay: number = a.vertices[i + 1]!;
      const az: number = a.vertices[i + 2]!;
      for (let j: number = 0; j < 3 * b.count; j += 3) {
        const bx: number = b.vertices[j]!;
        const by: number = b.vertices[j + 1]!;
        const bz: number = b.vertices[j + 2]!;
        const dx: number = translatedDifference(ax, m0 * bx + m1 * by + m2 * bz, tx);
        const dy: number = translatedDifference(ay, m3 * bx + m4 * by + m5 * bz, ty);
        const dz: number = translatedDifference(az, m6 * bx + m7 * by + m8 * bz, tz);
        const gap: number = x * dx + y * dy + z * dz;
        if (gap < least) least = gap;
      }
    }
    return least;
  }
  const i: number = 3 * furthest(a, x, y, z);
  const ax: number = a.vertices[i]!;
  const ay: number = a.vertices[i + 1]!;
  const az: number = a.vertices[i + 2]!;
  let least: number = Infinity;
  for (let j: number = 0; j < 3 * b.count; j += 3) {
    const bx: number = b.vertices[j]!;
    const by: number = b.vertices[j + 1]!;
    const bz: number = b.vertices[j + 2]!;
    const dx: number = translatedDifference(ax, m0 * bx + m1 * by + m2 * bz, tx);
    const dy: number = translatedDifference(ay, m3 * bx + m4 * by + m5 * bz, ty);
    const dz: number = translatedDifference(az, m6 * bx + m7 * by + m8 * bz, tz);
    const gap: number = x * dx + y * dy + z * dz;
    if (gap < least) least = gap;
  }
  return least;
}

/** Compute (b + shift) - a with the low part of the translated support. */
function translatedDifference(a: number, b: number, shift: number): number {
  const sum: number = b + shift;
  if (a === 0 || b === 0 || shift === 0) return sum - a;
  const low: number = Math.abs(b) >= Math.abs(shift)
    ? (b - sum) + shift
    : (shift - sum) + b;
  return (sum - a) + low;
}

/** A few axes cost less to scan than to partition the corners at every level. */
function indexed(
  { vertices, count }: ISeparationCore, directions: number, work: ISeparationWorkspace,
): ReturnType<typeof prepareFacetSupport> | undefined {
  if (count < 64 || directions < 32) return undefined;
  work.facetSupports ??= new WeakMap();
  const known = work.facetSupports;
  let read = known.get(vertices);
  if (!read) {
    read = prepareFacetSupport(vertices);
    known.set(vertices, read);
  }
  return read;
}

function furthest(
  { vertices, count }: ISeparationCore,
  x: number,
  y: number,
  z: number,
): number {
  let most: number = -Infinity;
  let at: number = 0;
  for (let i: number = 0, o: number = 0; i < count; ++i, o += 3) {
    const along: number = vertices[o]! * x +
      vertices[o +
      1]! * y +
      vertices[o +
      2]! * z;
    if (along > most) {
      most = along;
      at = i;
    }
  }
  return at;
}

function mask(values: Float64Array, at: number): number {
  return (values[at] === 0 ? 0 : 1) |
    (values[at + 1] === 0 ? 0 : 2) |
    (values[at + 2] === 0 ? 0 : 4);
}

function sameRotation(a: Float64Array | undefined, b: Float64Array | undefined): boolean {
  if (a === b) return true;
  if (!a || !b || a.length !== 4 || b.length !== 4) return false;
  return (a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3]) ||
    (a[0] === -b[0]! && a[1] === -b[1]! && a[2] === -b[2]! && a[3] === -b[3]!);
}

import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_MOUTH_CLOSED } from "../mouth/HUMAN_MOUTH_CLOSED";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownSections } from "./humanToothCrownSections";
import { humanToothLabialAxis } from "./humanToothLabialAxis";

/** Metres by which each crown is grown, and within which the drop is found. */
const MARGIN: number = HUMAN_MOUTH_CLOSED / 1000;

/** Farthest that two grown crowns surely stay apart, with the rounding of their bounds. */
const REACH: number = 2 * MARGIN + 1e-12;

/**
 * Free space required below the nominal occlusion. Each hull uses the
 * crown's width between its contacts on the arch. A crown meets those of its own
 * side.
 * The convex hull can overestimate the space needed between rounded cusps.
 *
 * @param teeth Placed crowns in the nominal bite.
 * @returns Downward translation of the entire lower arch, mm.
 */
export function humanBiteClearance(
  teeth: readonly IAutoMovieHumanToothPlacement[],
): number {
  const rows: Record<"upper" | "lower", IAutoMovieHumanToothPlacement[]> = { upper: [], lower: [] };
  const sides = { upper: 0, lower: 0 };
  const side = (tooth: IAutoMovieHumanToothPlacement): number => tooth.side === "left" ? 1 : 2;
  for (const tooth of teeth) {
    if (tooth.crown.missing) continue;
    rows[tooth.jaw].push(tooth);
    sides[tooth.jaw] |= side(tooth);
  }
  const symmetric: boolean = sides.upper === 3 && sides.lower === 3 &&
    mirroredJaw(rows.upper) && mirroredJaw(rows.lower);
  function row(jaw: "upper" | "lower", opposing: number): ICrown[] {
    const crowns: ICrown[] = [];
    for (const tooth of rows[jaw]) {
      if ((opposing & side(tooth)) !== 0 && (!symmetric || tooth.side === "right"))
        crowns.push(bound(tooth));
      else humanToothLabialAxis(tooth.axis, tooth.out);
    }
    return crowns;
  }
  const lower: ICrown[] = row("lower", sides.upper);
  const pairs: readonly IPair[] = row("upper", sides.lower)
    .flatMap((a) => lower.filter((b) => meetsBeside(a, b)).map((b): IPair => ({ a, b, height: b.maxY - a.minY })))
    // The pair that lies deepest in each other settles the drop, and the others are only tested.
    .sort((one, other) => other.height - one.height);
  if (pairs.length === 0) return 0;
  const found: ISeparation = { distance: 0, normal: { x: 0, y: 0, z: 0 } };
  const solvedPairs: { a: ICrown; b: ICrown }[] = [];
  let drop: number = 0;
  for (const { a, b, height } of pairs) {
    if (height - drop + REACH < 0) break;
    if (
      !symmetric &&
      solvedPairs.some(
        (prior): boolean =>
          prior.a.side !== a.side &&
          sameMirroredCrown(prior.a, a) &&
          sameMirroredCrown(prior.b, b),
      )
    )
      continue;
    solvedPairs.push({ a, b });
    if (apart(a, b, drop, found.normal)) continue;
    if (!gjkSeparation(a, b, drop, 2 * MARGIN, null)) continue;
    // The Minkowski difference is convex, so the vertical ray leaves it once, no later than where
    // the heights are apart. From there the lower crown may rise until it meets the plane that
    // separates both. Half a margin is left, so each place stays clear.
    let slide: number = height + 4 * MARGIN;
    while (slide - drop > MARGIN) {
      gjkSeparation(a, b, slide, Infinity, found);
      const rise: number = found.normal.y < 0
        ? -found.distance / found.normal.y
        : 0;
      if (rise > MARGIN)
        slide = Math.max(drop + MARGIN / 2, slide - rise + MARGIN / 2);
      else if (!gjkSeparation(a, b, slide - MARGIN, 2 * MARGIN, null)) slide -= MARGIN;
      else break;
    }
    drop = slide;
  }
  return drop * 1000;
}

interface ISeparation {
  distance: number;
  normal: { x: number; y: number; z: number };
}

/** Whether left and right teeth of one jaw are exact sagittal reflections `(x, y, -z)`. */
function mirroredJaw(jaw: readonly IAutoMovieHumanToothPlacement[]): boolean {
  const right: IAutoMovieHumanToothPlacement[] = [];
  const left: IAutoMovieHumanToothPlacement[] = [];
  for (const tooth of jaw)
    (tooth.side === "right" ? right : left).push(tooth);
  if (right.length === 0 || right.length !== left.length) return false;
  for (let i: number = 0; i < right.length; ++i) {
    const a: IAutoMovieHumanToothPlacement = right[i]!;
    const b: IAutoMovieHumanToothPlacement = left[i]!;
    if (
      a.crown.kind !== b.crown.kind ||
      a.crown.width !== b.crown.width ||
      a.crown.depth !== b.crown.depth ||
      a.crown.height !== b.crown.height ||
      a.crown.neck !== b.crown.neck ||
      a.crown.wear !== b.crown.wear
    )
      return false;
    const an: AutoMovieVector3Tuple = a.neck;
    const bn: AutoMovieVector3Tuple = b.neck;
    if (an[0] !== bn[0] || an[1] !== bn[1] || an[2] !== -bn[2]) return false;
    const aa: AutoMovieVector3Tuple = a.axis;
    const ba: AutoMovieVector3Tuple = b.axis;
    if (aa[0] !== ba[0] || aa[1] !== ba[1] || aa[2] !== -ba[2]) return false;
    const ao: AutoMovieVector3Tuple = a.out;
    const bo: AutoMovieVector3Tuple = b.out;
    if (ao[0] !== bo[0] || ao[1] !== bo[1] || ao[2] !== -bo[2]) return false;
  }
  return true;
}

/** A separating plane for the two full crown sketches is also one for
 * their convex hulls. A Gilbert step aims the next plane along the closest
 * point of the segment from the previous direction to the new support.
 * Spend at most a sort's worth of scans before running full GJK.
 * Only a strict gap beyond both margins can discharge a pair. */
function apart(
  a: ICrown, b: ICrown, drop: number, normal: IAutoMovieVector3,
): boolean {
  let x: number = (a.minX + a.maxX - b.minX - b.maxX) / 2;
  let y: number = (a.minY + a.maxY - b.minY - b.maxY) / 2 + drop;
  let z: number = (a.minZ + a.maxZ - b.minZ - b.maxZ) / 2;
  const size: number = a.count + b.count;
  const reach: number = REACH + 32 * Number.EPSILON * Math.max(a.scale, b.scale, drop);
  // The contact that set the drop often has a counterpart across the
  // arch. Reflect its plane, reversing the normal to point up from the
  // lower crown. Check both actual outlines even on an asymmetric bite.
  if (drop > 0 && normal.y < 0) {
    const nx: number = -normal.x;
    const ny: number = -normal.y;
    const nz: number = normal.z;
    const ui: number = crownSupportIndex(a.coords, -nx, -ny, -nz);
    const li: number = crownSupportIndex(b.coords, nx, ny, nz);
    const gap: number =
      nx * (a.coords[ui]! - b.coords[li]!) +
      ny * (a.coords[ui + 1]! - b.coords[li + 1]! + drop) +
      nz * (a.coords[ui + 2]! - b.coords[li + 2]!);
    if (gap > reach * Math.sqrt(nx * nx + ny * ny + nz * nz)) return true;
  }
  for (let span: number = 1; span < size; span *= 2) {
    const scale: number = x * x + y * y + z * z;
    if (!(scale > 0)) return false;
    const ui: number = crownSupportIndex(a.coords, -x, -y, -z);
    const li: number = crownSupportIndex(b.coords, x, y, z);
    const dx: number = a.coords[ui]! - b.coords[li]!;
    const dy: number = a.coords[ui + 1]! - b.coords[li + 1]! + drop;
    const dz: number = a.coords[ui + 2]! - b.coords[li + 2]!;
    const projection: number = x * dx + y * dy + z * dz;
    if (projection > reach * Math.sqrt(scale)) return true;
    const sx: number = x - dx;
    const sy: number = y - dy;
    const sz: number = z - dz;
    const length: number = sx * sx + sy * sy + sz * sz;
    if (!(scale > projection && length > 0)) return false;
    const share: number = Math.min(1, (scale - projection) / length);
    x -= share * sx;
    y -= share * sy;
    z -= share * sz;
  }
  return false;
}

/**
 * Exact 3D GJK distance between `conv(a)` and `conv(b) - (0, slide, 0)` without
 * building 3D convex hull meshes. Returns `true` when separation is strictly
 * below `cutoff`, and when `out` is provided writes distance less `2 * MARGIN`
 * and unit separating normal from `a` toward shifted `b`.
 */
function gjkSeparation(
  a: ICrown,
  b: ICrown,
  slide: number,
  cutoff: number,
  out: ISeparation | null,
): boolean {
  const ac: Float64Array = a.coords;
  const bc: Float64Array = b.coords;
  const eps: number = 64 * Number.EPSILON * Math.max(a.scale, b.scale, slide, 1e-6);

  // Initial search direction from lower toward upper so first vertex lands near the closest face.
  let vx: number = (a.minX + a.maxX - b.minX - b.maxX) * 0.5;
  let vy: number = (a.minY + a.maxY - b.minY - b.maxY) * 0.5 + slide;
  let vz: number = (a.minZ + a.maxZ - b.minZ - b.maxZ) * 0.5;
  if (vx * vx + vy * vy + vz * vz === 0) vy = 1;

  // Simplex holds up to 4 vertices of C = conv(A) - (conv(B) - (0, slide, 0)) in flat arrays.
  const sx: Float64Array = new Float64Array(4);
  const sy: Float64Array = new Float64Array(4);
  const sz: Float64Array = new Float64Array(4);
  let size: number = 0;

  // Seed with first support point along -v.
  {
    const ui: number = crownSupportIndex(ac, -vx, -vy, -vz);
    const li: number = crownSupportIndex(bc, vx, vy, vz);
    vx = ac[ui]! - bc[li]!;
    vy = ac[ui + 1]! - bc[li + 1]! + slide;
    vz = ac[ui + 2]! - bc[li + 2]!;
    sx[0] = vx;
    sy[0] = vy;
    sz[0] = vz;
    size = 1;
  }

  const closest: Float64Array = new Float64Array(3);
  const scratch: ISimplexScratch = {
    keep: new Int32Array(3),
    bestKeep: new Int32Array(3),
    trialOut: new Float64Array(3),
    trialKeep: new Int32Array(3),
    nx: new Float64Array(3),
    ny: new Float64Array(3),
    nz: new Float64Array(3),
  };
  for (let iter: number = 0; iter < 64; ++iter) {
    const vSq: number = vx * vx + vy * vy + vz * vz;
    if (vSq <= 1e-30) {
      if (out !== null) {
        out.distance = -2 * MARGIN;
        out.normal.x = 0;
        out.normal.y = 0;
        out.normal.z = 0;
      }
      return true;
    }
    const vLen: number = Math.sqrt(vSq);
    if (out === null && vLen < cutoff - eps) return true;

    const ui: number = crownSupportIndex(ac, -vx, -vy, -vz);
    const li: number = crownSupportIndex(bc, vx, vy, vz);
    const wx: number = ac[ui]! - bc[li]!;
    const wy: number = ac[ui + 1]! - bc[li + 1]! + slide;
    const wz: number = ac[ui + 2]! - bc[li + 2]!;

    const wv: number = wx * vx + wy * vy + wz * vz;
    const lb: number = wv / vLen;
    if (out === null && lb > cutoff + eps) return false;

    let dup: boolean = false;
    for (let k: number = 0; k < size; ++k) {
      if (sx[k] === wx && sy[k] === wy && sz[k] === wz) {
        dup = true;
        break;
      }
    }
    if (dup || vSq - wv <= 1e-18 * vSq || vLen - lb <= 1e-13) {
      if (vLen >= cutoff) return false;
      if (out !== null) {
        out.distance = vLen - 2 * MARGIN;
        out.normal.x = -vx / vLen;
        out.normal.y = -vy / vLen;
        out.normal.z = -vz / vLen;
      }
      return true;
    }

    sx[size] = wx;
    sy[size] = wy;
    sz[size] = wz;
    ++size;
    size = reduceSimplex(sx, sy, sz, size, closest, scratch);
    if (size === 0) {
      if (out !== null) {
        out.distance = -2 * MARGIN;
        out.normal.x = 0;
        out.normal.y = 0;
        out.normal.z = 0;
      }
      return true;
    }
    vx = closest[0]!;
    vy = closest[1]!;
    vz = closest[2]!;
  }

  const finalLen: number = Math.sqrt(vx * vx + vy * vy + vz * vz);
  if (finalLen >= cutoff) return false;
  if (out !== null) {
    out.distance = finalLen - 2 * MARGIN;
    if (finalLen > 0) {
      out.normal.x = -vx / finalLen;
      out.normal.y = -vy / finalLen;
      out.normal.z = -vz / finalLen;
    } else {
      out.normal.x = 0;
      out.normal.y = 0;
      out.normal.z = 0;
    }
  }
  return true;
}

interface ISimplexScratch {
  readonly keep: Int32Array;
  readonly bestKeep: Int32Array;
  readonly trialOut: Float64Array;
  readonly trialKeep: Int32Array;
  readonly nx: Float64Array;
  readonly ny: Float64Array;
  readonly nz: Float64Array;
}

const TETRA_FACES: readonly (readonly [number, number, number, number])[] = [
  [3, 2, 1, 0],
  [3, 1, 0, 2],
  [3, 0, 2, 1],
  [2, 1, 0, 3],
];

/**
 * Closest point on the simplex to the origin, reducing to the minimal supporting
 * sub-simplex. Returns `0` when the origin lies inside a tetrahedron.
 */
function reduceSimplex(
  sx: Float64Array,
  sy: Float64Array,
  sz: Float64Array,
  size: number,
  out: Float64Array,
  scratch: ISimplexScratch,
): number {
  if (size === 1) {
    out[0] = sx[0]!;
    out[1] = sy[0]!;
    out[2] = sz[0]!;
    return 1;
  }
  if (size === 2) {
    const ax: number = sx[1]!;
    const ay: number = sy[1]!;
    const az: number = sz[1]!;
    const bx: number = sx[0]!;
    const by: number = sy[0]!;
    const bz: number = sz[0]!;
    const abx: number = bx - ax;
    const aby: number = by - ay;
    const abz: number = bz - az;
    const dotAO: number = -(abx * ax + aby * ay + abz * az);
    if (dotAO <= 0) {
      sx[0] = ax;
      sy[0] = ay;
      sz[0] = az;
      out[0] = ax;
      out[1] = ay;
      out[2] = az;
      return 1;
    }
    const abSq: number = abx * abx + aby * aby + abz * abz;
    if (dotAO >= abSq) {
      out[0] = bx;
      out[1] = by;
      out[2] = bz;
      return 1;
    }
    const t: number = dotAO / abSq;
    out[0] = ax + t * abx;
    out[1] = ay + t * aby;
    out[2] = az + t * abz;
    return 2;
  }
  if (size === 3) {
    const { keep, nx, ny, nz } = scratch;
    const n: number = closestOnTriangle(
      sx[2]!, sy[2]!, sz[2]!,
      sx[1]!, sy[1]!, sz[1]!,
      sx[0]!, sy[0]!, sz[0]!,
      2, 1, 0,
      out,
      keep,
    );
    for (let i: number = 0; i < n; ++i) {
      const idx: number = keep[i]!;
      nx[i] = sx[idx]!;
      ny[i] = sy[idx]!;
      nz[i] = sz[idx]!;
    }
    for (let i: number = 0; i < n; ++i) {
      sx[i] = nx[i]!;
      sy[i] = ny[i]!;
      sz[i] = nz[i]!;
    }
    return n;
  }

  // Tetrahedron: check whether origin lies inside all 4 outward-facing planes.
  let bestDistSq: number = Infinity;
  let bestN: number = 0;
  let bestX: number = 0;
  let bestY: number = 0;
  let bestZ: number = 0;
  const { bestKeep, trialOut, trialKeep, nx, ny, nz } = scratch;
  let outsideAny: boolean = false;
  for (let f: number = 0; f < 4; ++f) {
    const [ia, ib, ic, id] = TETRA_FACES[f]!;
    const ax: number = sx[ia]!;
    const ay: number = sy[ia]!;
    const az: number = sz[ia]!;
    const abx: number = sx[ib]! - ax;
    const aby: number = sy[ib]! - ay;
    const abz: number = sz[ib]! - az;
    const acx: number = sx[ic]! - ax;
    const acy: number = sy[ic]! - ay;
    const acz: number = sz[ic]! - az;
    let fnx: number = aby * acz - abz * acy;
    let fny: number = abz * acx - abx * acz;
    let fnz: number = abx * acy - aby * acx;
    const opp: number = fnx * (sx[id]! - ax) + fny * (sy[id]! - ay) + fnz * (sz[id]! - az);
    if (opp > 0) {
      fnx = -fnx;
      fny = -fny;
      fnz = -fnz;
    }
    // Origin is strictly on the outward side of this face iff dot(n, -a) > 0.
    if (-(fnx * ax + fny * ay + fnz * az) > 0) {
      outsideAny = true;
      const n: number = closestOnTriangle(
        ax, ay, az,
        sx[ib]!, sy[ib]!, sz[ib]!,
        sx[ic]!, sy[ic]!, sz[ic]!,
        ia, ib, ic,
        trialOut,
        trialKeep,
      );
      const tx: number = trialOut[0]!;
      const ty: number = trialOut[1]!;
      const tz: number = trialOut[2]!;
      const dSq: number = tx * tx + ty * ty + tz * tz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestN = n;
        bestX = tx;
        bestY = ty;
        bestZ = tz;
        for (let k: number = 0; k < n; ++k) bestKeep[k] = trialKeep[k]!;
      }
    }
  }
  if (!outsideAny) return 0;
  for (let i: number = 0; i < bestN; ++i) {
    const idx: number = bestKeep[i]!;
    nx[i] = sx[idx]!;
    ny[i] = sy[idx]!;
    nz[i] = sz[idx]!;
  }
  for (let i: number = 0; i < bestN; ++i) {
    sx[i] = nx[i]!;
    sy[i] = ny[i]!;
    sz[i] = nz[i]!;
  }
  out[0] = bestX;
  out[1] = bestY;
  out[2] = bestZ;
  return bestN;
}

/** Exact Voronoi-region closest point on triangle `(A, B, C)` to the origin (Ericson §5.1.5). */
function closestOnTriangle(
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  cx: number, cy: number, cz: number,
  ia: number, ib: number, ic: number,
  out: Float64Array,
  keep: Int32Array,
): number {
  const abx: number = bx - ax;
  const aby: number = by - ay;
  const abz: number = bz - az;
  const acx: number = cx - ax;
  const acy: number = cy - ay;
  const acz: number = cz - az;

  const d1: number = -(abx * ax + aby * ay + abz * az);
  const d2: number = -(acx * ax + acy * ay + acz * az);
  if (d1 <= 0 && d2 <= 0) {
    out[0] = ax;
    out[1] = ay;
    out[2] = az;
    keep[0] = ia;
    return 1;
  }

  const d3: number = -(abx * bx + aby * by + abz * bz);
  const d4: number = -(acx * bx + acy * by + acz * bz);
  if (d3 >= 0 && d4 <= d3) {
    out[0] = bx;
    out[1] = by;
    out[2] = bz;
    keep[0] = ib;
    return 1;
  }

  const vc: number = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v: number = d1 / (d1 - d3);
    out[0] = ax + v * abx;
    out[1] = ay + v * aby;
    out[2] = az + v * abz;
    keep[0] = ib;
    keep[1] = ia;
    return 2;
  }

  const d5: number = -(abx * cx + aby * cy + abz * cz);
  const d6: number = -(acx * cx + acy * cy + acz * cz);
  if (d6 >= 0 && d5 <= d6) {
    out[0] = cx;
    out[1] = cy;
    out[2] = cz;
    keep[0] = ic;
    return 1;
  }

  const vb: number = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w: number = d2 / (d2 - d6);
    out[0] = ax + w * acx;
    out[1] = ay + w * acy;
    out[2] = az + w * acz;
    keep[0] = ic;
    keep[1] = ia;
    return 2;
  }

  const va: number = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w: number = (d4 - d3) / (d4 - d3 + (d5 - d6));
    out[0] = bx + w * (cx - bx);
    out[1] = by + w * (cy - by);
    out[2] = bz + w * (cz - bz);
    keep[0] = ic;
    keep[1] = ib;
    return 2;
  }

  const denom: number = 1 / (va + vb + vc);
  const v: number = vb * denom;
  const w: number = vc * denom;
  out[0] = ax + abx * v + acx * w;
  out[1] = ay + aby * v + acy * w;
  out[2] = az + abz * v + acz * w;
  keep[0] = ic;
  keep[1] = ib;
  keep[2] = ia;
  return 3;
}

/** Starting offset in flat coordinate buffer of the first crown sample farthest along `(x, y, z)`. */
function crownSupportIndex(
  coords: Float64Array, x: number, y: number, z: number,
): number {
  let best: number = 0;
  let high: number = -Infinity;
  for (let i: number = 0; i < coords.length; i += 3) {
    const value: number = coords[i]! * x + coords[i + 1]! * y + coords[i + 2]! * z;
    if (value > high) {
      high = value;
      best = i;
    }
  }
  return best;
}

/** Two crowns of one side, by how far the lower one reaches above the edge of the upper one. */
interface IPair {
  readonly a: ICrown;
  readonly b: ICrown;
  readonly height: number;
}

/** Whether two crowns of one side can meet when one of them moves up or down. */
function meetsBeside(a: ICrown, b: ICrown): boolean {
  return a.side === b.side &&
    a.maxX + REACH >= b.minX && b.maxX + REACH >= a.minX &&
    a.maxZ + REACH >= b.minZ && b.maxZ + REACH >= a.minZ;
}

interface ICrown {
  readonly side: IAutoMovieHumanToothPlacement["side"];
  readonly coords: Float64Array;
  readonly count: number;
  readonly scale: number;
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** Bound the crown by the readings of its sketches and its tip, in metres. */
function bound(tooth: IAutoMovieHumanToothPlacement): ICrown {
  const crown: IHumanToothCrownSections = humanToothCrownSections(tooth);
  let count: number = 1;
  for (const { outline } of crown.rows) count += outline.length;
  const coords: Float64Array = new Float64Array(3 * count);
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  let cursor: number = 0;
  function write(x: number, y: number, z: number): void {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    coords[cursor] = x;
    coords[cursor + 1] = y;
    coords[cursor + 2] = z;
    cursor += 3;
  }
  const tip: AutoMovieVector3Tuple = crown.tip;
  write(tip[0] / 1000, tip[1] / 1000, tip[2] / 1000);
  const ox: number = tooth.neck[0];
  const oy: number = tooth.neck[1];
  const oz: number = tooth.neck[2];
  const ax: number = crown.axis[0];
  const ay: number = crown.axis[1];
  const az: number = crown.axis[2];
  const ux: number = crown.u[0];
  const uy: number = crown.u[1];
  const uz: number = crown.u[2];
  const vx: number = crown.v[0];
  const vy: number = crown.v[1];
  const vz: number = crown.v[2];
  for (const { above, outline } of crown.rows) {
    const bx: number = ox + above * ax;
    const by: number = oy + above * ay;
    const bz: number = oz + above * az;
    for (let i: number = 0; i < outline.length; ++i) {
      const [side, front] = outline[i]!;
      write(
        (bx + side * ux + front * vx) / 1000,
        (by + side * uy + front * vy) / 1000,
        (bz + side * uz + front * vz) / 1000,
      );
    }
  }
  const scale: number = Math.max(
    Math.abs(minX), Math.abs(maxX),
    Math.abs(minY), Math.abs(maxY),
    Math.abs(minZ), Math.abs(maxZ),
  );
  return { side: tooth.side, coords, count, scale, minX, maxX, minY, maxY, minZ, maxZ };
}

/** Whether two crowns on opposite sides are exact sagittal reflections `(x, y, -z)`. */
function sameMirroredCrown(a: ICrown, b: ICrown): boolean {
  if (a.count !== b.count) return false;
  if (
    Math.abs(a.minX - b.minX) > 1e-9 ||
    Math.abs(a.maxX - b.maxX) > 1e-9 ||
    Math.abs(a.minY - b.minY) > 1e-9 ||
    Math.abs(a.maxY - b.maxY) > 1e-9 ||
    Math.abs(a.minZ + b.maxZ) > 1e-9 ||
    Math.abs(a.maxZ + b.minZ) > 1e-9
  )
    return false;
  const ac: Float64Array = a.coords;
  const bc: Float64Array = b.coords;
  for (let i: number = 0; i < ac.length; i += 3) {
    if (
      Math.abs(ac[i]! - bc[i]!) > 1e-9 ||
      Math.abs(ac[i + 1]! - bc[i + 1]!) > 1e-9 ||
      Math.abs(ac[i + 2]! + bc[i + 2]!) > 1e-9
    )
      return false;
  }
  return true;
}

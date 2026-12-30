import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_TRUNK_FORM } from "../limb/HUMAN_TRUNK_FORM";

const NOTCH: number = HUMAN_TRUNK_FORM.stations.find(
  ({ level }) => level === "suprasternale",
)!.place;

/** Address suprasternale notch stations identically to `composeHumanSkin`. */
export function resolveSketchPlaces(sketch: IHumanSkinSketch): readonly number[] {
  const { places, suprasternale: notch } = sketch;
  if (!places) {
    const n: number = sketch.rows.length;
    const out: number[] = new Array<number>(n);
    for (let r: number = 0; r < n; ++r) out[r] = r;
    return out;
  }
  if (notch === undefined) return places;
  const low: number = Math.floor(NOTCH);
  const high: number = low + 1;
  return places.map((place) => {
    if (
      notch <= low ||
      notch >= high ||
      notch === NOTCH ||
      place <= low ||
      place >= high
    ) {
      return place;
    }
    if (place === notch) return NOTCH;
    const end: number = place < notch ? low : high;
    return end + ((place - end) / (notch - end)) * (NOTCH - end);
  });
}

/**
 * Sample a point on an `IHumanSkinSketch` at continuous row `rowF` and periodic column `colF`,
 * writing directly into `out[offset..offset+2]` with zero tuple allocations.
 */
export function sampleSketchInto(
  sketch: IHumanSkinSketch,
  rowF: number,
  colF: number,
  mirrorX: boolean,
  out: Float64Array,
  offset: number,
): void {
  const rows = sketch.rows;
  const rCount: number = rows.length;
  const cCount: number = rows[0]!.length;

  let r0: number;
  let r1: number;
  let tr: number;
  if (sketch.start === undefined) {
    const wrapped: number = ((rowF % rCount) + rCount) % rCount;
    r0 = Math.floor(wrapped);
    r1 = r0 + 1 === rCount ? 0 : r0 + 1;
    tr = wrapped - r0;
  } else {
    const clamped: number = rowF <= 0 ? 0 : rowF >= rCount - 1 ? rCount - 1 : rowF;
    r0 = Math.floor(clamped);
    r1 = r0 + 1 >= rCount ? rCount - 1 : r0 + 1;
    tr = clamped - r0;
  }

  let wrappedC: number = colF >= 0 && colF < cCount ? colF : colF % cCount;
  if (wrappedC < 0) wrappedC += cCount;
  const c0: number = Math.floor(wrappedC);
  const c1: number = c0 + 1 === cCount ? 0 : c0 + 1;
  const tc: number = wrappedC - c0;

  const row0 = rows[r0]!;
  const row1 = rows[r1]!;
  const p00 = row0[c0]!;
  const p01 = row0[c1]!;
  const p10 = row1[c0]!;
  const p11 = row1[c1]!;

  const omr: number = 1 - tr;
  const omc: number = 1 - tc;
  const w00: number = omr * omc;
  const w01: number = omr * tc;
  const w10: number = tr * omc;
  const w11: number = tr * tc;

  const x: number = w00 * p00[0] + w01 * p01[0] + w10 * p10[0] + w11 * p11[0];
  out[offset] = mirrorX ? -x : x;
  out[offset + 1] = w00 * p00[1] + w01 * p01[1] + w10 * p10[1] + w11 * p11[1];
  out[offset + 2] = w00 * p00[2] + w01 * p01[2] + w10 * p10[2] + w11 * p11[2];
}

const SCRATCH3: Float64Array = new Float64Array(3);

/** Convenience tuple wrapper around `sampleSketchInto`. */
export function sampleSketchGrid(
  sketch: IHumanSkinSketch,
  rowF: number,
  colF: number,
  mirrorX: boolean = false,
): AutoMovieVector3Tuple {
  sampleSketchInto(sketch, rowF, colF, mirrorX, SCRATCH3, 0);
  return [SCRATCH3[0]!, SCRATCH3[1]!, SCRATCH3[2]!];
}

/** Interpolate the station address along `places` at continuous row `rowF`. */
export function sampleSketchStation(
  places: readonly number[],
  rowF: number,
  periodicR: boolean = false,
): number {
  const n: number = places.length;
  if (n === 0) return rowF;
  if (periodicR) {
    const wrapped: number = ((rowF % n) + n) % n;
    const i0: number = Math.floor(wrapped);
    const t: number = wrapped - i0;
    return places[i0]! + t * (places[(i0 + 1) % n]! - places[i0]!);
  }
  const clamped: number = rowF <= 0 ? 0 : rowF >= n - 1 ? n - 1 : rowF;
  const i0: number = Math.floor(clamped);
  const i1: number = i0 + 1 >= n ? n - 1 : i0 + 1;
  return places[i0]! + (clamped - i0) * (places[i1]! - places[i0]!);
}

/** Find continuous row index where `places[row]` equals `targetPlace` (monotonic places). */
export function findRowByPlace(places: readonly number[], targetPlace: number): number {
  const n: number = places.length;
  if (n <= 1) return 0;
  const rising: boolean = places[n - 1]! >= places[0]!;
  if (rising) {
    if (targetPlace <= places[0]!) return 0;
    if (targetPlace >= places[n - 1]!) return n - 1;
    for (let i: number = 0; i < n - 1; ++i) {
      const a: number = places[i]!;
      const b: number = places[i + 1]!;
      if (targetPlace >= a && targetPlace <= b) {
        return b > a ? i + (targetPlace - a) / (b - a) : i;
      }
    }
    return n - 1;
  }
  if (targetPlace >= places[0]!) return 0;
  if (targetPlace <= places[n - 1]!) return n - 1;
  for (let i: number = 0; i < n - 1; ++i) {
    const a: number = places[i]!;
    const b: number = places[i + 1]!;
    if (targetPlace <= a && targetPlace >= b) {
      return a > b ? i + (a - targetPlace) / (a - b) : i;
    }
  }
  return n - 1;
}

/** Compute centroid of a sketch ring at integer or fractional row `rowF`. */
export function sketchRingCenter(
  sketch: IHumanSkinSketch,
  rowF: number,
  mirrorX: boolean = false,
): AutoMovieVector3Tuple {
  const r: number = Math.max(0, Math.min(sketch.rows.length - 1, Math.round(rowF)));
  const row = sketch.rows[r]!;
  let sx: number = 0;
  let sy: number = 0;
  let sz: number = 0;
  for (let c: number = 0; c < row.length; ++c) {
    const p = row[c]!;
    sx += p[0];
    sy += p[1];
    sz += p[2];
  }
  const inv: number = 1 / row.length;
  return [mirrorX ? -sx * inv : sx * inv, sy * inv, sz * inv];
}

/**
 * Find the continuous row index in `[minRow, maxRow]` along column `colF` of `sketch`
 * that comes closest to target point `(tx, ty, tz)` — used to seat branch collars
 * (shoulder/axilla, hip/groin, toe/finger webs) smoothly along the true 3D intersection curve.
 */
export function findNearestRowAlongColumn(
  sketch: IHumanSkinSketch,
  colF: number,
  tx: number,
  ty: number,
  tz: number,
  minRow: number,
  maxRow: number,
  mirrorX: boolean,
): number {
  const rows = sketch.rows;
  const r0: number = Math.max(0, Math.floor(minRow));
  const r1: number = Math.min(rows.length - 1, Math.ceil(maxRow));
  const cCount: number = rows[0]!.length;
  const cIdx: number = ((Math.round(colF) % cCount) + cCount) % cCount;
  const signX: number = mirrorX ? -1 : 1;
  let bestR: number = r0;
  let bestD2: number = Infinity;
  for (let r: number = r0; r <= r1; ++r) {
    const p = rows[r]![cIdx]!;
    const dx: number = signX * p[0] - tx;
    const dy: number = p[1] - ty;
    const dz: number = p[2] - tz;
    const d2: number = dx * dx + dy * dy + dz * dz;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestR = r;
    }
  }
  return bestR;
}

/**
 * Align a closed loop of `M` target positions (flat or tuple array) to a sketch's periodic
 * column coordinate `[0, C)` with zero twist and guaranteed matching traversal direction.
 * Uses flat Float64Array buffers for zero inner-loop allocations.
 */
export function alignSketchColumnsToLoop(
  sketch: IHumanSkinSketch,
  rowF: number,
  targetLoop: readonly AutoMovieVector3Tuple[],
  mirrorX: boolean = false,
): Float64Array {
  const m: number = targetLoop.length;
  const cCount: number = sketch.rows[0]!.length;
  const ringBuf: Float64Array = new Float64Array(cCount * 3);
  for (let c: number = 0; c < cCount; ++c) {
    sampleSketchInto(sketch, rowF, c, mirrorX, ringBuf, c * 3);
  }
  const tBuf: Float64Array = new Float64Array(m * 3);
  const loopArc: Float64Array = new Float64Array(m);
  let totalLoopArc: number = 0;
  for (let k: number = 0; k < m; ++k) {
    const a = targetLoop[k]!;
    tBuf[3 * k] = a[0];
    tBuf[3 * k + 1] = a[1];
    tBuf[3 * k + 2] = a[2];
    loopArc[k] = totalLoopArc;
    const b = targetLoop[k + 1 === m ? 0 : k + 1]!;
    totalLoopArc += AutoMovieGeometryMath.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  if (totalLoopArc > 1e-9) {
    const invArc: number = cCount / totalLoopArc;
    const invUni: number = cCount / m;
    // Blend 50% arc-length + 50% uniform column progression so wide bridge edges (e.g. heavyMan groin)
    // never jump >10% of the child circumference in a single quad!
    for (let k: number = 0; k < m; ++k) {
      loopArc[k] = 0.5 * (loopArc[k]! * invArc) + 0.5 * (k * invUni);
    }
  } else {
    const inv: number = cCount / m;
    for (let k: number = 0; k < m; ++k) loopArc[k] = k * inv;
  }

  let bestScore: number = Infinity;
  let bestStart: number = 0;
  let bestDir: number = 1;
  const stride: number = m >= 32 ? 2 : 1;
  for (const dir of [1, -1] as const) {
    for (let start: number = 0; start < cCount; ++start) {
      let score: number = 0;
      for (let k: number = 0; k < m; k += stride) {
        let cf: number = (start + dir * loopArc[k]!) % cCount;
        if (cf < 0) cf += cCount;
        const c0: number = Math.round(cf) % cCount;
        const ro: number = c0 * 3;
        const to: number = k * 3;
        const dx: number = tBuf[to]! - ringBuf[ro]!;
        const dy: number = tBuf[to + 1]! - ringBuf[ro + 1]!;
        const dz: number = tBuf[to + 2]! - ringBuf[ro + 2]!;
        score += dx * dx + dy * dy + dz * dz;
        // Remaining squares cannot improve a tie. Keep the first traversal.
        if (score >= bestScore) break;
      }
      if (score < bestScore) {
        bestScore = score;
        bestStart = start;
        bestDir = dir;
      }
    }
  }
  const out: Float64Array = new Float64Array(m);
  for (let k: number = 0; k < m; ++k) {
    let cf: number = (bestStart + bestDir * loopArc[k]!) % cCount;
    if (cf < 0) cf += cCount;
    out[k] = cf;
  }
  return out;
}

/** Linearly blend two 3D points `a` and `b` with factor `t in [0, 1]`. */
export function mixPoint(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  t: number,
): AutoMovieVector3Tuple {
  const u: number = 1 - t;
  return [u * a[0] + t * b[0], u * a[1] + t * b[1], u * a[2] + t * b[2]];
}

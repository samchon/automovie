import type { IAutoMovieConicArc } from "../../../geometry/curve/IAutoMovieConicArc";
import type { IAutoMovieConicArcField } from "../../../geometry/curve/IAutoMovieConicArcField";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { expBinary64, logBinary64 } from "../../binary64/binary64Operations";

const LN3: number = logBinary64(3);
const LN2: number = logBinary64(2);

/** Read prepared G2 source partials at the final primal clock. */
export function read(
  patch: IAutoMovieConicHermite.IPatch<IAutoMovieConicFieldJet.IJet>,
  ray: IAutoMovieConicArc.IRay,
): IAutoMovieConicArcField.IRead {
  const position: "first" | "interior" | "last" = ray.position;
  if (position === "interior" && ray.clock === null)
    return refuseGeometry(
      "measurement",
      "A G2 source reading requires the selected interior log-odds clock.",
      { path: "$input.ray.clock", value: ray.clock },
    );

  let px: IAutoMovieConicFieldJet.IJet;
  let py: IAutoMovieConicFieldJet.IJet;
  let tx0: number;
  let tx1: number;
  let tx2: number;
  let ty0: number;
  let ty1: number;
  let ty2: number;

  if (position === "first") {
    const ext: IAutoMovieConicFieldJet.IJet = patch.extent;
    px = [ext[0], ext[1], ext[2], ext[3], ext[4], ext[5]];
    py = [0, 0, 0, 0, 0, 0];
    tx0 = 0;
    tx1 = 0;
    tx2 = 0;
    ty0 = 1;
    ty1 = 0;
    ty2 = 0;
  } else if (position === "last") {
    const ext: IAutoMovieConicFieldJet.IJet = patch.extent;
    const def: IAutoMovieConicFieldJet.IJet = patch.deficit;
    const h: IAutoMovieConicFieldJet.IJet = patch.height;
    px = [
      ext[0] - def[0],
      ext[1] - def[1],
      ext[2] - def[2],
      ext[3] - def[3],
      ext[4] - def[4],
      ext[5] - def[5],
    ];
    py = [h[0], h[1], h[2], h[3], h[4], h[5]];
    const first: readonly [
      IAutoMovieConicFieldJet.IJet,
      IAutoMovieConicFieldJet.IJet,
    ] = patch.points[2]!;
    const last: readonly [
      IAutoMovieConicFieldJet.IJet,
      IAutoMovieConicFieldJet.IJet,
    ] = patch.points[3]!;
    const dx0: number = last[0][0] - first[0][0];
    const dx1: number = last[0][1] - first[0][1];
    const dx2: number = last[0][2] - first[0][2];
    const dy0: number = last[1][0] - first[1][0];
    const dy1: number = last[1][1] - first[1][1];
    const dy2: number = last[1][2] - first[1][2];
    const x0: number = def[0] * dx0;
    const x1: number = def[1] * dx0 + def[0] * dx1;
    const x2: number = def[2] * dx0 + def[0] * dx2;
    const y0: number = h[0] * dy0;
    const y1: number = h[1] * dy0 + h[0] * dy1;
    const y2: number = h[2] * dy0 + h[0] * dy2;

    const scale: number = Math.max(Math.abs(x0), Math.abs(y0));
    const nx0: number = x0 / scale;
    const nx1: number = (x1 - nx0 * 0) / scale;
    const nx2: number = (x2 - nx0 * 0) / scale;
    const ny0: number = y0 / scale;
    const ny1: number = (y1 - ny0 * 0) / scale;
    const ny2: number = (y2 - ny0 * 0) / scale;
    const sumSq0: number = nx0 * nx0 + ny0 * ny0;
    const sumSq1: number = nx1 * nx0 + nx0 * nx1 + (ny1 * ny0 + ny0 * ny1);
    const sumSq2: number = nx2 * nx0 + nx0 * nx2 + (ny2 * ny0 + ny0 * ny2);
    const root0: number = Math.sqrt(sumSq0);
    const root1: number = sumSq1 / (2 * root0);
    const root2: number = sumSq2 / (2 * root0);
    const edge0: number = scale * root0;
    const edge1: number = 0 * root0 + scale * root1;
    const edge2: number = 0 * root0 + scale * root2;

    const negX0: number = 0 - x0;
    const negX1: number = 0 - x1;
    const negX2: number = 0 - x2;
    tx0 = negX0 / edge0;
    tx1 = (negX1 - tx0 * edge1) / edge0;
    tx2 = (negX2 - tx0 * edge2) / edge0;
    ty0 = y0 / edge0;
    ty1 = (y1 - ty0 * edge1) / edge0;
    ty2 = (y2 - ty0 * edge2) / edge0;
  } else {
    const clock: number = ray.clock!;
    // 4 raw (24), 4 logs (24), 6 xs (18), 6 ys (18), 2 sums (6) -> 90 doubles
    const buf: Float64Array = new Float64Array(90);
    // raw[0..3] at offsets 0, 6, 12, 18
    let maximum: number = -Infinity;
    let pivot: number = 0;
    for (let i: number = 0; i < 4; ++i) {
      const w: IAutoMovieConicFieldJet.IJet = patch.weights[i]!;
      const w0: number = w[0];
      const ws: number = w[1] / w0;
      const wp: number = w[2] / w0;
      const shift: number = (i === 1 || i === 2 ? LN3 : 0) + i * clock;
      const o: number = i * 6;
      const r0: number = logBinary64(w0) + shift;
      buf[o] = r0;
      buf[o + 1] = ws + 0;
      buf[o + 2] = wp + 0;
      buf[o + 3] = w[3] / w0 - ws * ws + 0;
      buf[o + 4] = w[4] / w0 - ws * wp + 0;
      buf[o + 5] = w[5] / w0 - wp * wp + 0;
      if (i === 0 || r0 > maximum) {
        maximum = r0;
        pivot = i;
      }
    }

    // sumAtMaximum(AD, raw, maximum)
    let sum0: number = 0;
    let sum1: number = 0;
    let sum2: number = 0;
    let sum3: number = 0;
    let sum4: number = 0;
    let sum5: number = 0;
    for (let i: number = 0; i < 4; ++i) {
      const o: number = i * 6;
      const d0: number = buf[o]! - maximum;
      const d1: number = buf[o + 1]! - 0;
      const d2: number = buf[o + 2]! - 0;
      const d3: number = buf[o + 3]! - 0;
      const d4: number = buf[o + 4]! - 0;
      const d5: number = buf[o + 5]! - 0;
      const e0: number = expBinary64(d0);
      const e1: number = e0 * d1;
      const e2: number = e0 * d2;
      sum0 += e0;
      sum1 += e1;
      sum2 += e2;
      sum3 += e0 * d3 + e1 * d1;
      sum4 += e0 * d4 + e1 * d2;
      sum5 += e0 * d5 + e2 * d2;
    }
    const logSumS: number = sum1 / sum0;
    const logSumP: number = sum2 / sum0;
    const norm0: number = maximum + logBinary64(sum0);
    const norm1: number = 0 + logSumS;
    const norm2: number = 0 + logSumP;
    const norm3: number = 0 + (sum3 / sum0 - logSumS * logSumS);
    const norm4: number = 0 + (sum4 / sum0 - logSumS * logSumP);
    const norm5: number = 0 + (sum5 / sum0 - logSumP * logSumP);

    // logs[0..3] at offsets 24, 30, 36, 42
    const base: readonly [
      IAutoMovieConicFieldJet.IJet,
      IAutoMovieConicFieldJet.IJet,
    ] = patch.points[pivot]!;
    const bx: IAutoMovieConicFieldJet.IJet = base[0];
    const by: IAutoMovieConicFieldJet.IJet = base[1];
    let x0: number = bx[0];
    let x1: number = bx[1];
    let x2: number = bx[2];
    let x3: number = bx[3];
    let x4: number = bx[4];
    let x5: number = bx[5];
    let y0: number = by[0];
    let y1: number = by[1];
    let y2: number = by[2];
    let y3: number = by[3];
    let y4: number = by[4];
    let y5: number = by[5];

    for (let i: number = 0; i < 4; ++i) {
      const ro: number = i * 6;
      const lo: number = 24 + ro;
      const l0: number = buf[ro]! - norm0;
      const l1: number = buf[ro + 1]! - norm1;
      const l2: number = buf[ro + 2]! - norm2;
      const l3: number = buf[ro + 3]! - norm3;
      const l4: number = buf[ro + 4]! - norm4;
      const l5: number = buf[ro + 5]! - norm5;
      buf[lo] = l0;
      buf[lo + 1] = l1;
      buf[lo + 2] = l2;
      buf[lo + 3] = l3;
      buf[lo + 4] = l4;
      buf[lo + 5] = l5;

      const p0: number = expBinary64(l0);
      const p1: number = p0 * l1;
      const p2: number = p0 * l2;
      const p3: number = p0 * l3 + p1 * l1;
      const p4: number = p0 * l4 + p1 * l2;
      const p5: number = p0 * l5 + p2 * l2;

      const pt: readonly [
        IAutoMovieConicFieldJet.IJet,
        IAutoMovieConicFieldJet.IJet,
      ] = patch.points[i]!;
      const ptx: IAutoMovieConicFieldJet.IJet = pt[0];
      const dx0: number = ptx[0] - bx[0];
      const dx1: number = ptx[1] - bx[1];
      const dx2: number = ptx[2] - bx[2];
      const dx3: number = ptx[3] - bx[3];
      const dx4: number = ptx[4] - bx[4];
      const dx5: number = ptx[5] - bx[5];
      x0 += p0 * dx0;
      x1 += p1 * dx0 + p0 * dx1;
      x2 += p2 * dx0 + p0 * dx2;
      x3 += p3 * dx0 + 2 * p1 * dx1 + p0 * dx3;
      x4 += p4 * dx0 + p1 * dx2 + p2 * dx1 + p0 * dx4;
      x5 += p5 * dx0 + 2 * p2 * dx2 + p0 * dx5;

      const pty: IAutoMovieConicFieldJet.IJet = pt[1];
      const dy0: number = pty[0] - by[0];
      const dy1: number = pty[1] - by[1];
      const dy2: number = pty[2] - by[2];
      const dy3: number = pty[3] - by[3];
      const dy4: number = pty[4] - by[4];
      const dy5: number = pty[5] - by[5];
      y0 += p0 * dy0;
      y1 += p1 * dy0 + p0 * dy1;
      y2 += p2 * dy0 + p0 * dy2;
      y3 += p3 * dy0 + 2 * p1 * dy1 + p0 * dy3;
      y4 += p4 * dy0 + p1 * dy2 + p2 * dy1 + p0 * dy4;
      y5 += p5 * dy0 + 2 * p2 * dy2 + p0 * dy5;
    }

    const ext: IAutoMovieConicFieldJet.IJet = patch.extent;
    const def: IAutoMovieConicFieldJet.IJet = patch.deficit;
    const h: IAutoMovieConicFieldJet.IJet = patch.height;
    px = [
      ext[0] - def[0] * x0,
      ext[1] - (def[1] * x0 + def[0] * x1),
      ext[2] - (def[2] * x0 + def[0] * x2),
      ext[3] - (def[3] * x0 + 2 * def[1] * x1 + def[0] * x3),
      ext[4] - (def[4] * x0 + def[1] * x2 + def[2] * x1 + def[0] * x4),
      ext[5] - (def[5] * x0 + 2 * def[2] * x2 + def[0] * x5),
    ];
    py = [
      h[0] * y0,
      h[1] * y0 + h[0] * y1,
      h[2] * y0 + h[0] * y2,
      h[3] * y0 + 2 * h[1] * y1 + h[0] * y3,
      h[4] * y0 + h[1] * y2 + h[2] * y1 + h[0] * y4,
      h[5] * y0 + 2 * h[2] * y2 + h[0] * y5,
    ];

    // direction(AD, patch, reading, "interior") — only [0..2] needed by finish().
    // xs at buf[48..65], ys at buf[66..83], scratch logSum at buf[84..89]
    const xsBuf: Float64Array = buf.subarray(48, 66);
    const ysBuf: Float64Array = buf.subarray(66, 84);
    let xsCount: number = 0;
    let ysCount: number = 0;
    for (let i: number = 0; i < 4; ++i) {
      const li: number = 24 + i * 6;
      const li0: number = buf[li]!;
      const li1: number = buf[li + 1]!;
      const li2: number = buf[li + 2]!;
      const pi: readonly [
        IAutoMovieConicFieldJet.IJet,
        IAutoMovieConicFieldJet.IJet,
      ] = patch.points[i]!;
      for (let j: number = i + 1; j < 4; ++j) {
        const lj: number = 24 + j * 6;
        const diff: number = j - i;
        const logDiff: number = diff === 1 ? 0 : diff === 2 ? LN2 : LN3;
        const c0: number = li0 + buf[lj]! + logDiff;
        const c1: number = li1 + buf[lj + 1]! + 0;
        const c2: number = li2 + buf[lj + 2]! + 0;
        const pj: readonly [
          IAutoMovieConicFieldJet.IJet,
          IAutoMovieConicFieldJet.IJet,
        ] = patch.points[j]!;
        const dx0: number = pj[0][0] - pi[0][0];
        if (dx0 > 0) {
          const dx1: number = pj[0][1] - pi[0][1];
          const dx2: number = pj[0][2] - pi[0][2];
          const xo: number = xsCount * 3;
          xsBuf[xo] = c0 + logBinary64(dx0);
          xsBuf[xo + 1] = c1 + dx1 / dx0;
          xsBuf[xo + 2] = c2 + dx2 / dx0;
          xsCount++;
        }
        const dy0: number = pj[1][0] - pi[1][0];
        if (dy0 > 0) {
          const dy1: number = pj[1][1] - pi[1][1];
          const dy2: number = pj[1][2] - pi[1][2];
          const yo: number = ysCount * 3;
          ysBuf[yo] = c0 + logBinary64(dy0);
          ysBuf[yo + 1] = c1 + dy1 / dy0;
          ysBuf[yo + 2] = c2 + dy2 / dy0;
          ysCount++;
        }
      }
    }

    logSum3(xsBuf, xsCount, buf, 84);
    logSum3(ysBuf, ysCount, buf, 87);
    const lDef: Float64Array = buf.subarray(0, 6);
    log3(lDef, 0, def[0], def[1], def[2]);
    log3(lDef, 3, h[0], h[1], h[2]);
    const lx0: number = lDef[0]! + buf[84]!;
    const lx1: number = lDef[1]! + buf[85]!;
    const lx2: number = lDef[2]! + buf[86]!;
    const ly0: number = lDef[3]! + buf[87]!;
    const ly1: number = lDef[4]! + buf[88]!;
    const ly2: number = lDef[5]! + buf[89]!;

    const gauge: number = Math.max(lx0, ly0);
    const vx0: number = expBinary64(lx0 - gauge);
    const vx1: number = vx0 * (lx1 - 0);
    const vx2: number = vx0 * (lx2 - 0);
    const vy0: number = expBinary64(ly0 - gauge);
    const vy1: number = vy0 * (ly1 - 0);
    const vy2: number = vy0 * (ly2 - 0);

    const nScale: number = Math.max(Math.abs(vx0), Math.abs(vy0));
    const nx0: number = vx0 / nScale;
    const nx1: number = (vx1 - nx0 * 0) / nScale;
    const nx2: number = (vx2 - nx0 * 0) / nScale;
    const ny0: number = vy0 / nScale;
    const ny1: number = (vy1 - ny0 * 0) / nScale;
    const ny2: number = (vy2 - ny0 * 0) / nScale;
    const sumSq0: number = nx0 * nx0 + ny0 * ny0;
    const sumSq1: number = nx1 * nx0 + nx0 * nx1 + (ny1 * ny0 + ny0 * ny1);
    const sumSq2: number = nx2 * nx0 + nx0 * nx2 + (ny2 * ny0 + ny0 * ny2);
    const root0: number = Math.sqrt(sumSq0);
    const root1: number = sumSq1 / (2 * root0);
    const root2: number = sumSq2 / (2 * root0);
    const speed0: number = nScale * root0;
    const speed1: number = 0 * root0 + nScale * root1;
    const speed2: number = 0 * root0 + nScale * root2;

    const negVx0: number = 0 - vx0;
    const negVx1: number = 0 - vx1;
    const negVx2: number = 0 - vx2;
    tx0 = negVx0 / speed0;
    tx1 = (negVx1 - tx0 * speed1) / speed0;
    tx2 = (negVx2 - tx0 * speed2) / speed0;
    ty0 = vy0 / speed0;
    ty1 = (vy1 - ty0 * speed1) / speed0;
    ty2 = (vy2 - ty0 * speed2) / speed0;
  }

  if (ray.reverse) {
    const tmpPoint: IAutoMovieConicFieldJet.IJet = px;
    px = py;
    py = tmpPoint;
    const origTx0: number = tx0;
    const origTx1: number = tx1;
    const origTx2: number = tx2;
    tx0 = 0 - ty0;
    tx1 = 0 - ty1;
    tx2 = 0 - ty2;
    ty0 = 0 - origTx0;
    ty1 = 0 - origTx1;
    ty2 = 0 - origTx2;
  }

  return {
    success: true,
    value: {
      point: [px, py],
      tangent: [
        [tx0, tx1, tx2],
        [ty0, ty1, ty2],
      ],
      radial: [...ray.radial],
      logCurvature: ray.logCurvature,
    },
  };
}

/** Log of a 3-lane `[v, ds, dp]` jet. */
function log3(
  out: Float64Array,
  offset: number,
  a0: number,
  a1: number,
  a2: number,
): void {
  out[offset] = logBinary64(a0);
  out[offset + 1] = a1 / a0;
  out[offset + 2] = a2 / a0;
}

/** Stable `logSum` over `count` 3-lane `[v, ds, dp]` entries in `buf`. */
function logSum3(
  buf: Float64Array,
  count: number,
  out: Float64Array,
  outOffset: number,
): void {
  if (count === 0) {
    out[outOffset] = -Infinity;
    out[outOffset + 1] = 0;
    out[outOffset + 2] = 0;
    return;
  }
  let largest: number = buf[0]!;
  for (let i: number = 1; i < count; ++i) {
    const v: number = buf[i * 3]!;
    if (v > largest) largest = v;
  }
  let s0: number = 0;
  let s1: number = 0;
  let s2: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const o: number = i * 3;
    const d0: number = buf[o]! - largest;
    const d1: number = buf[o + 1]! - 0;
    const d2: number = buf[o + 2]! - 0;
    const e0: number = expBinary64(d0);
    s0 += e0;
    s1 += e0 * d1;
    s2 += e0 * d2;
  }
  out[outOffset] = largest + logBinary64(s0);
  out[outOffset + 1] = 0 + s1 / s0;
  out[outOffset + 2] = 0 + s2 / s0;
}

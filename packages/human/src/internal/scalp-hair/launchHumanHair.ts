import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanHairFlow } from "./IHumanHairFlow";

/**
 * Launch direction of one draped guide: the comb away from the parting, the
 * crown's whorl, the skin normal, the spikes and the fall, at least 0.20
 * outward.
 *
 * Ported from the initial tangent of `generate_procedural_groom`
 * (src/charbaby/hair/procedural_corpus.py at 047e164d, MIT, Copyright (c) 2026
 * charbaby contributors) with its bangs and layers at zero and the whorl at the
 * middle of its author's ranges, turning the more frequent way. The author's
 * axes point to the wearer's left, backward and up.
 *
 * @param cranium Head whose half widths normalize the root.
 * @param flow Styled parting, sweep and spikes.
 * @param position Root on the skin, figure metres.
 * @param normal Unit outward skin normal at the root.
 * @returns Unit direction in the figure frame.
 */
export function launchHumanHair(
  cranium: Pick<IHumanHairCranium, "breadth" | "centre" | "depth" | "height">,
  flow: Pick<IHumanHairFlow, "part" | "spike" | "sweep">,
  position: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const x: number = position[0] - cranium.centre[0];
  const y: number = position[1] - cranium.centre[1];
  const z: number = position[2] - cranium.centre[2];
  const ux: number = -z / cranium.breadth;
  const uy: number = -x / cranium.depth;
  const uz: number = y / cranium.height;
  const uLen: number = Math.hypot(ux, uy, uz);
  if (uLen === 0)
    throw new Error("A hair root lies at the head's centre.");
  const sx: number = ux / uLen;
  const sy: number = uy / uLen;
  const sz: number = uz / uLen;
  // Inverse of the author's equal-area disk, where sz = 1 - 2 rho^2.
  const sine: number = Math.hypot(sx, sy);
  const rho: number = Math.sqrt(Math.max(0, (1 - sz) / 2));
  const part: number = flow.part ?? 0;
  const du: number = (sine === 0 ? 0 : 0.54 * rho * sx / sine) - 0.14 * part;
  const dv: number = (sine === 0 ? 0 : 0.54 * rho * sy / sine) -
    ((0.54 + 0.64) / 2 - 0.5);
  const away: number = Math.max(1e-4, Math.hypot(du, dv));
  const whorl: number = 0.35 * Math.exp(-(away / 0.22) * (away / 0.22));
  // Interleave roots deterministically within +/-0.18 breadth of the side part
  // so opposing sweep directions bridge across the part instead of opening a
  // bare scalp gap on short cuts.
  const partJitter: number = flow.part === null
    ? 0
    : 0.18 * (2 * rootHash(position) - 1);
  const side: number = flow.part === null
    ? 0
    : Math.tanh((-z - (part + partJitter) * cranium.breadth) / 0.024);
  const front: number = clamp((0.025 + x) / cranium.depth);
  const crown: number = clamp((sz - 0.35) / 0.6);
  const { spike, sweep }: typeof flow = flow;
  const nx: number = normal[0];
  const ny: number = normal[1];
  const nz: number = normal[2];
  const left: number = -nz;
  const back: number = -nx;
  const up: number = ny;
  // Spiral tangentially around the crown whorl instead of radiating straight
  // outward so short cuts do not open a bare cowlick dot at the whorl centre.
  const r0: number =
    0.45 * sweep * side * front + whorl * (0.2 * du - 0.8 * dv) / away +
    (0.45 + 0.35 * spike) * left;
  const r1: number =
    0.3 * front + whorl * (0.2 * dv + 0.8 * du) / away +
    (0.4 + 0.3 * spike) * back;
  const r2: number =
    spike * (0.75 * clamp(sz + 0.25) + 0.25 * up) +
    (1 - spike) * (0.4 * up - 0.55 * (1 - 0.6 * crown));
  const outward: number = r0 * left + r1 * back + r2 * up;
  const lift: number = Math.max(0, 0.2 - outward);
  let lx: number = -(r1 + lift * back);
  let ly: number = r2 + lift * up;
  let lz: number = -(r0 + lift * left);
  let lLen: number = Math.hypot(lx, ly, lz);
  if (lLen === 0) throw new Error("A hair root has no launch direction.");
  lx /= lLen;
  ly /= lLen;
  lz /= lLen;
  // Keep swept short/crop cuts lying tangentially over the scalp near the side
  // part and crown whorl where opposing sweep and whorl terms can cancel out,
  // preventing edge-on bristle gaps while preserving >= 0.20 outward departure.
  if (spike === 0) {
    const outDot: number = lx * nx + ly * ny + lz * nz;
    if (outDot > 0.36) {
      let tx: number = lx - outDot * nx;
      let ty: number = ly - outDot * ny;
      let tz: number = lz - outDot * nz;
      let tLen: number = Math.hypot(tx, ty, tz);
      const sweepZ: number = side >= 0 ? -0.45 : 0.45;
      const fx: number = -0.85;
      const fy: number = -0.25;
      const fDot: number = fx * nx + fy * ny + sweepZ * nz;
      const btx: number = fx - fDot * nx;
      const bty: number = fy - fDot * ny;
      const btz: number = sweepZ - fDot * nz;
      const btLen: number = Math.hypot(btx, bty, btz);
      if (btLen > 0) {
        const deficit: number = Math.max(0, 0.55 - tLen);
        if (deficit > 0) {
          tx += (deficit / btLen) * btx;
          ty += (deficit / btLen) * bty;
          tz += (deficit / btLen) * btz;
          tLen = Math.hypot(tx, ty, tz);
        }
      }
      if (tLen > 0) {
        const targetOut: number = 0.28;
        const targetTan: number = Math.sqrt(1 - targetOut * targetOut) / tLen;
        lx = targetOut * nx + targetTan * tx;
        ly = targetOut * ny + targetTan * ty;
        lz = targetOut * nz + targetTan * tz;
        lLen = Math.hypot(lx, ly, lz);
        lx /= lLen;
        ly /= lLen;
        lz /= lLen;
      }
    }
  }
  return [lx, ly, lz];
}

function rootHash(position: AutoMovieVector3Tuple): number {
  const ix: number = Math.round(position[0] * 10000);
  const iy: number = Math.round(position[1] * 10000);
  const iz: number = Math.round(position[2] * 10000);
  let h: number =
    (Math.imul(ix, 374761393) +
      Math.imul(iy, 668265263) +
      Math.imul(iz, 1442695041)) >>>
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

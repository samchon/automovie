import * as AutoMovieGeometryConicOperations from "../../../operations/AutoMovieGeometryConicOperations";
import type { IPreparedChainJet1 } from "./IPreparedChainJet1";

const CHAIN_RAY_HIT = AutoMovieGeometryConicOperations.CHAIN_RAY_HIT;

/**
 * Evaluate `[R, dR/ds, dR/dphi]` in scalar registers at the current
 * {@link CHAIN_RAY_HIT} and write them into `out[offset .. offset + 2]`.
 *
 * Returns `false` when `dPhi/dt <= 0`.
 */
export function evaluateChainJet1AtHit(
  pieces: IPreparedChainJet1,
  out: Float64Array,
  offset: number,
): boolean {
  const arcs: Float64Array = pieces.compiled.arcs;
  const base: number = pieces.derivativeOffset + CHAIN_RAY_HIT.index * 5;
  const next: number =
    CHAIN_RAY_HIT.index + 1 === pieces.compiled.count
      ? pieces.derivativeOffset
      : base + 5;
  const arc: number = CHAIN_RAY_HIT.index << 3;
  const t: number = CHAIN_RAY_HIT.t;
  const u: number = 1 - t;

  const b0_0: number = u * u;
  const b0_t: number = -u + -u;
  const ut0: number = u * t;
  const ut_t: number = -t + u;
  const wj0: number = arcs[arc + 7]!;
  const wj1: number = arcs[base + 4]!;
  const b1_0: number = 2 * (wj0 * ut0);
  const b1_s: number = 2 * (wj1 * ut0 + 0);
  const b1_t: number = 2 * (wj0 * ut_t);
  const b2_0: number = t * t;
  const b2_t: number = t + t;

  const den0: number = b0_0 + b1_0 + b2_0;
  const den_s: number = b1_s;
  const den_t: number = b0_t + b1_t + b2_t;

  const p0x_0: number = arcs[arc + 1]!;
  const p0x_1: number = arcs[base]!;
  const ax_0: number = arcs[arc + 3]!;
  const ax_1: number = arcs[base + 2]!;
  const p2x_0: number = arcs[arc + 5]!;
  const p2x_1: number = arcs[next]!;

  const nx0: number = b0_0 * p0x_0 + b1_0 * ax_0 + b2_0 * p2x_0;
  const nx_s: number =
    b0_0 * p0x_1 + (b1_s * ax_0 + b1_0 * ax_1) + b2_0 * p2x_1;
  const nx_t: number = b0_t * p0x_0 + b1_t * ax_0 + b2_t * p2x_0;
  const bx0: number = nx0 / den0;
  const bx_s: number = (nx_s - bx0 * den_s) / den0;
  const bx_t: number = (nx_t - bx0 * den_t) / den0;

  const p0y_0: number = arcs[arc + 2]!;
  const p0y_1: number = arcs[base + 1]!;
  const ay_0: number = arcs[arc + 4]!;
  const ay_1: number = arcs[base + 3]!;
  const p2y_0: number = arcs[arc + 6]!;
  const p2y_1: number = arcs[next + 1]!;

  const ny0: number = b0_0 * p0y_0 + b1_0 * ay_0 + b2_0 * p2y_0;
  const ny_s: number =
    b0_0 * p0y_1 + (b1_s * ay_0 + b1_0 * ay_1) + b2_0 * p2y_1;
  const ny_t: number = b0_t * p0y_0 + b1_t * ay_0 + b2_t * p2y_0;
  const by0: number = ny0 / den0;
  const by_s: number = (ny_s - by0 * den_s) / den0;
  const by_t: number = (ny_t - by0 * den_t) / den0;

  const q: number = bx0 * bx0 + by0 * by0;
  const pt: number = (bx0 * by_t - by0 * bx_t) / q;
  if (pt <= 0) return false;

  const ps: number = (bx0 * by_s - by0 * bx_s) / q;
  const r0: number = Math.sqrt(q);
  const twoR: number = 2 * r0;
  const q_s: number = bx_s * bx0 + bx0 * bx_s + (by_s * by0 + by0 * by_s);
  const q_t: number = bx_t * bx0 + bx0 * bx_t + (by_t * by0 + by0 * by_t);
  const r_s: number = q_s / twoR;
  const r_t: number = q_t / twoR;

  const tp: number = 1 / pt;
  const ts: number = -ps / pt;
  out[offset] = r0;
  out[offset + 1] = r_s + r_t * ts;
  out[offset + 2] = r_t * tp;
  return true;
}

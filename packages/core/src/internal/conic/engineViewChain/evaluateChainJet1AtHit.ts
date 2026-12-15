import { CHAIN_RAY_HIT } from "./CHAIN_RAY_HIT";
import type { IPreparedChainJet1 } from "./IPreparedChainJet1";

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
  const idx: number = CHAIN_RAY_HIT.index;
  const t: number = CHAIN_RAY_HIT.t;
  const u: number = 1 - t;

  const b0_0: number = u * u;
  const b0_t: number = -u + -u;
  const ut0: number = u * t;
  const ut_t: number = -t + u;
  const wj0: number = pieces.w0[idx]!;
  const wj1: number = pieces.w1[idx]!;
  const b1_0: number = 2 * (wj0 * ut0);
  const b1_s: number = 2 * (wj1 * ut0 + 0);
  const b1_t: number = 2 * (wj0 * ut_t);
  const b2_0: number = t * t;
  const b2_t: number = t + t;

  const den0: number = b0_0 + b1_0 + b2_0;
  const den_s: number = b1_s;
  const den_t: number = b0_t + b1_t + b2_t;

  const p0x_0: number = pieces.p0x0[idx]!;
  const p0x_1: number = pieces.p0x1[idx]!;
  const ax_0: number = pieces.ax0[idx]!;
  const ax_1: number = pieces.ax1[idx]!;
  const p2x_0: number = pieces.p2x0[idx]!;
  const p2x_1: number = pieces.p2x1[idx]!;

  const nx0: number = b0_0 * p0x_0 + b1_0 * ax_0 + b2_0 * p2x_0;
  const nx_s: number =
    b0_0 * p0x_1 + (b1_s * ax_0 + b1_0 * ax_1) + b2_0 * p2x_1;
  const nx_t: number = b0_t * p0x_0 + b1_t * ax_0 + b2_t * p2x_0;
  const bx0: number = nx0 / den0;
  const bx_s: number = (nx_s - bx0 * den_s) / den0;
  const bx_t: number = (nx_t - bx0 * den_t) / den0;

  const p0y_0: number = pieces.p0y0[idx]!;
  const p0y_1: number = pieces.p0y1[idx]!;
  const ay_0: number = pieces.ay0[idx]!;
  const ay_1: number = pieces.ay1[idx]!;
  const p2y_0: number = pieces.p2y0[idx]!;
  const p2y_1: number = pieces.p2y1[idx]!;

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

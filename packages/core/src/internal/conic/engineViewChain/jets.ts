import type {
  IAutoMovieConicFieldJet,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { AD } from "../engineConicFieldJet/AD";
import { CHAIN_RAY_HIT } from "./CHAIN_RAY_HIT";
import type { ICompiledChainSection } from "./ICompiledChainSection";
import type { IJetsPiece } from "./IJetsPiece";
import { compileChainSection } from "./compileChainSection";
import { crossJet } from "./crossJet";
import { of } from "./of";
import { phaseJet } from "./phaseJet";
import { primal } from "./primal";
import { solveChainRay } from "./solveChainRay";

function isStationOnlyJet(jet: IAutoMovieConicFieldJet.IJet): boolean {
  return jet[2] === 0 && jet[4] === 0 && jet[5] === 0;
}

/**
 * Prepare the native jets of a chain at one station.
 *
 * Each phase reads its ray and the radius Hessian over station and phase. The
 * reader returns `null` where `read` has none or the phase speed vanishes.
 * Returns the chain's fault instead of a reader.
 */
export function jets(
  input: IAutoMovieViewChain.IFieldInput,
): IAutoMovieResult<
  (phi: number) => IAutoMovieViewChain.IReading | null,
  IAutoMovieGeometryError,
  null
> {
  const section: IAutoMovieViewChain.ISection = of(primal(input));
  if (section.fault !== null) return refuseGeometry("surface", section.fault);
  const compiled: ICompiledChainSection = compileChainSection(section)!;
  const K: number = input.points.length;

  // Station-only jets of every arc: its ends, its control point and its weight.
  const pieces: IJetsPiece[] = section.arcs.map(
    (_: IAutoMovieViewChain.IArc, j: number): IJetsPiece => {
      const k: number = (j + 1) % K;
      const [P0, T0, P2, T2] = [
        input.points[j]!,
        input.tangents[j]!,
        input.points[k]!,
        input.tangents[k]!,
      ];
      const d: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] =
        [AD.subtract(P2[0], P0[0]), AD.subtract(P2[1], P0[1])];
      const a: IAutoMovieConicFieldJet.IJet = AD.divide(
        crossJet(d, T2),
        crossJet(T0, T2),
      );
      const A: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] =
        [
          AD.add(P0[0], AD.multiply(a, T0[0])),
          AD.add(P0[1], AD.multiply(a, T0[1])),
        ];
      const w: IAutoMovieConicFieldJet.IJet = AD.divide(
        input.shoulders[j]!,
        AD.subtract(AD.constant(1), input.shoulders[j]!),
      );
      return { P0, A, P2, w };
    },
  );

  let stationOnly: boolean = true;
  for (let j: number = 0; j < K; ++j) {
    const piece: IJetsPiece = pieces[j]!;
    if (
      !isStationOnlyJet(piece.P0[0]) ||
      !isStationOnlyJet(piece.P0[1]) ||
      !isStationOnlyJet(piece.A[0]) ||
      !isStationOnlyJet(piece.A[1]) ||
      !isStationOnlyJet(piece.P2[0]) ||
      !isStationOnlyJet(piece.P2[1]) ||
      !isStationOnlyJet(piece.w)
    ) {
      stationOnly = false;
      break;
    }
  }

  if (stationOnly) {
    // Unpack station-only piece jets `[v, dv/ds, d2v/ds2]` into flat SoA
    // buffers so per-phase evaluation runs purely in scalar registers with
    // zero intermediate jet allocations and exact IEEE-754 operation parity.
    const p0x0: Float64Array = new Float64Array(K);
    const p0x1: Float64Array = new Float64Array(K);
    const p0x3: Float64Array = new Float64Array(K);
    const p0y0: Float64Array = new Float64Array(K);
    const p0y1: Float64Array = new Float64Array(K);
    const p0y3: Float64Array = new Float64Array(K);
    const ax0: Float64Array = new Float64Array(K);
    const ax1: Float64Array = new Float64Array(K);
    const ax3: Float64Array = new Float64Array(K);
    const ay0: Float64Array = new Float64Array(K);
    const ay1: Float64Array = new Float64Array(K);
    const ay3: Float64Array = new Float64Array(K);
    const p2x0: Float64Array = new Float64Array(K);
    const p2x1: Float64Array = new Float64Array(K);
    const p2x3: Float64Array = new Float64Array(K);
    const p2y0: Float64Array = new Float64Array(K);
    const p2y1: Float64Array = new Float64Array(K);
    const p2y3: Float64Array = new Float64Array(K);
    const w0: Float64Array = new Float64Array(K);
    const w1: Float64Array = new Float64Array(K);
    const w3: Float64Array = new Float64Array(K);
    for (let j: number = 0; j < K; ++j) {
      const piece: IJetsPiece = pieces[j]!;
      p0x0[j] = piece.P0[0][0];
      p0x1[j] = piece.P0[0][1];
      p0x3[j] = piece.P0[0][3];
      p0y0[j] = piece.P0[1][0];
      p0y1[j] = piece.P0[1][1];
      p0y3[j] = piece.P0[1][3];
      ax0[j] = piece.A[0][0];
      ax1[j] = piece.A[0][1];
      ax3[j] = piece.A[0][3];
      ay0[j] = piece.A[1][0];
      ay1[j] = piece.A[1][1];
      ay3[j] = piece.A[1][3];
      p2x0[j] = piece.P2[0][0];
      p2x1[j] = piece.P2[0][1];
      p2x3[j] = piece.P2[0][3];
      p2y0[j] = piece.P2[1][0];
      p2y1[j] = piece.P2[1][1];
      p2y3[j] = piece.P2[1][3];
      w0[j] = piece.w[0];
      w1[j] = piece.w[1];
      w3[j] = piece.w[3];
    }

    const value: (phi: number) => IAutoMovieViewChain.IReading | null = (
      phi: number,
    ): IAutoMovieViewChain.IReading | null => {
      if (!solveChainRay(compiled, phi)) return null;
      const idx: number = CHAIN_RAY_HIT.index;
      const t: number = CHAIN_RAY_HIT.t;
      const u: number = 1 - t;

      // Basis jets over (s, t).
      const b0_0: number = u * u;
      const b0_2: number = -u + -u;
      const b0_5: number = 2;

      const ut0: number = u * t;
      const ut2: number = -t + u;
      const ut5: number = -2;

      const wj0: number = w0[idx]!;
      const wj1: number = w1[idx]!;
      const wj3: number = w3[idx]!;

      const b1_0: number = 2 * (wj0 * ut0);
      const b1_1: number = 2 * (wj1 * ut0 + 0);
      const b1_2: number = 2 * (wj0 * ut2);
      const b1_3: number = 2 * (wj3 * ut0 + 0);
      const b1_4: number = 2 * (wj1 * ut2);
      const b1_5: number = 2 * (wj0 * ut5);

      const b2_0: number = t * t;
      const b2_2: number = t + t;
      const b2_5: number = 2;

      const d0: number = b0_0 + b1_0 + b2_0;
      const d1: number = b1_1;
      const d2: number = b0_2 + b1_2 + b2_2;
      const d3: number = b1_3;
      const d4: number = b1_4;
      const d5: number = b0_5 + b1_5 + b2_5;

      // Bx = (b0 * P0x + b1 * Ax + b2 * P2x) / den
      const px0: number = p0x0[idx]!;
      const px1: number = p0x1[idx]!;
      const px3: number = p0x3[idx]!;
      const axj0: number = ax0[idx]!;
      const axj1: number = ax1[idx]!;
      const axj3: number = ax3[idx]!;
      const qx0: number = p2x0[idx]!;
      const qx1: number = p2x1[idx]!;
      const qx3: number = p2x3[idx]!;

      const nx0: number = b0_0 * px0 + b1_0 * axj0 + b2_0 * qx0;
      const nx1: number =
        b0_0 * px1 + (b1_1 * axj0 + b1_0 * axj1) + b2_0 * qx1;
      const nx2: number = b0_2 * px0 + b1_2 * axj0 + b2_2 * qx0;
      const nx3: number =
        b0_0 * px3 +
        (b1_3 * axj0 + 2 * b1_1 * axj1 + b1_0 * axj3) +
        b2_0 * qx3;
      const nx4: number =
        b0_2 * px1 + (b1_4 * axj0 + b1_2 * axj1) + b2_2 * qx1;
      const nx5: number = b0_5 * px0 + b1_5 * axj0 + b2_5 * qx0;

      const bx0: number = nx0 / d0;
      const bx1: number = (nx1 - bx0 * d1) / d0;
      const bx2: number = (nx2 - bx0 * d2) / d0;
      const bx3: number = (nx3 - 2 * bx1 * d1 - bx0 * d3) / d0;
      const bx4: number = (nx4 - bx1 * d2 - bx2 * d1 - bx0 * d4) / d0;
      const bx5: number = (nx5 - 2 * bx2 * d2 - bx0 * d5) / d0;

      // By = (b0 * P0y + b1 * Ay + b2 * P2y) / den
      const py0: number = p0y0[idx]!;
      const py1: number = p0y1[idx]!;
      const py3: number = p0y3[idx]!;
      const ayj0: number = ay0[idx]!;
      const ayj1: number = ay1[idx]!;
      const ayj3: number = ay3[idx]!;
      const qy0: number = p2y0[idx]!;
      const qy1: number = p2y1[idx]!;
      const qy3: number = p2y3[idx]!;

      const ny0: number = b0_0 * py0 + b1_0 * ayj0 + b2_0 * qy0;
      const ny1: number =
        b0_0 * py1 + (b1_1 * ayj0 + b1_0 * ayj1) + b2_0 * qy1;
      const ny2: number = b0_2 * py0 + b1_2 * ayj0 + b2_2 * qy0;
      const ny3: number =
        b0_0 * py3 +
        (b1_3 * ayj0 + 2 * b1_1 * ayj1 + b1_0 * ayj3) +
        b2_0 * qy3;
      const ny4: number =
        b0_2 * py1 + (b1_4 * ayj0 + b1_2 * ayj1) + b2_2 * qy1;
      const ny5: number = b0_5 * py0 + b1_5 * ayj0 + b2_5 * qy0;

      const by0: number = ny0 / d0;
      const by1: number = (ny1 - by0 * d1) / d0;
      const by2: number = (ny2 - by0 * d2) / d0;
      const by3: number = (ny3 - 2 * by1 * d1 - by0 * d3) / d0;
      const by4: number = (ny4 - by1 * d2 - by2 * d1 - by0 * d4) / d0;
      const by5: number = (ny5 - 2 * by2 * d2 - by0 * d5) / d0;

      // Phi partials (phaseJet without unneeded atan2 value).
      const q0: number = bx0 * bx0 + by0 * by0;
      const cross2: number = bx0 * by2 - by0 * bx2;
      const pt: number = cross2 / q0;
      if (pt <= 0) return null;

      const cross1: number = bx0 * by1 - by0 * bx1;
      const p1: number = cross1 / q0;
      const q0sq: number = q0 * q0;
      const qd1: number = 2 * (bx0 * bx1 + by0 * by1);
      const qd2: number = 2 * (bx0 * bx2 + by0 * by2);
      const p3: number =
        (bx1 * by1 + bx0 * by3 - by1 * bx1 - by0 * bx3) / q0 -
        (cross1 * qd1) / q0sq;
      const p4: number =
        (bx2 * by1 + bx0 * by4 - by2 * bx1 - by0 * bx4) / q0 -
        (cross1 * qd2) / q0sq;
      const p5: number =
        (bx2 * by2 + bx0 * by5 - by2 * bx2 - by0 * bx5) / q0 -
        (cross2 * qd2) / q0sq;

      // Q = Bx^2 + By^2 and R = sqrt(Q), matching AD.sqrt(AD.add(AD.multiply...)).
      const q1: number = bx1 * bx0 + bx0 * bx1 + (by1 * by0 + by0 * by1);
      const q2: number = bx2 * bx0 + bx0 * bx2 + (by2 * by0 + by0 * by2);
      const q3: number =
        bx3 * bx0 +
        2 * bx1 * bx1 +
        bx0 * bx3 +
        (by3 * by0 + 2 * by1 * by1 + by0 * by3);
      const q4: number =
        bx4 * bx0 +
        bx1 * bx2 +
        bx2 * bx1 +
        bx0 * bx4 +
        (by4 * by0 + by1 * by2 + by2 * by1 + by0 * by4);
      const q5: number =
        bx5 * bx0 +
        2 * bx2 * bx2 +
        bx0 * bx5 +
        (by5 * by0 + 2 * by2 * by2 + by0 * by5);

      const r0: number = Math.sqrt(q0);
      const twoR: number = 2 * r0;
      const r1: number = q1 / twoR;
      const r2: number = q2 / twoR;
      const r3: number = q3 / twoR - (r1 / r0) * r1;
      const r4: number = q4 / twoR - (r1 / r0) * r2;
      const r5: number = q5 / twoR - (r2 / r0) * r2;

      // Invert t(s, phi) and compose R(s, t(s, phi)).
      const tp: number = 1 / pt;
      const ts: number = -p1 / pt;
      const tpp: number = -p5 * tp * tp * tp;
      const tsp: number = -(p4 + p5 * ts) * tp * tp;
      const tss: number = -(p3 + 2 * p4 * ts + p5 * ts * ts) / pt;

      return {
        point: [CHAIN_RAY_HIT.x, CHAIN_RAY_HIT.y],
        radial: [
          r0,
          r1 + r2 * ts,
          r2 * tp,
          r3 + 2 * r4 * ts + r5 * ts * ts + r2 * tss,
          (r4 + r5 * ts) * tp + r2 * tsp,
          r5 * tp * tp + r2 * tpp,
        ],
        sided: CHAIN_RAY_HIT.sided,
      };
    };
    return { success: true, value };
  }

  // General 6-component input fallback preserving exact AD semantics.
  const value: (phi: number) => IAutoMovieViewChain.IReading | null = (
    phi: number,
  ): IAutoMovieViewChain.IReading | null => {
    if (!solveChainRay(compiled, phi)) return null;
    const { P0, A, P2, w }: IJetsPiece = pieces[CHAIN_RAY_HIT.index]!;
    const t: IAutoMovieConicFieldJet.IJet = [CHAIN_RAY_HIT.t, 0, 1, 0, 0, 0];
    const u: IAutoMovieConicFieldJet.IJet = AD.subtract(AD.constant(1), t);
    const b0: IAutoMovieConicFieldJet.IJet = AD.multiply(u, u);
    const b1: IAutoMovieConicFieldJet.IJet = AD.multiply(
      AD.constant(2),
      AD.multiply(w, AD.multiply(u, t)),
    );
    const b2: IAutoMovieConicFieldJet.IJet = AD.multiply(t, t);
    const den: IAutoMovieConicFieldJet.IJet = AD.add(AD.add(b0, b1), b2);
    const B: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] = [
      AD.divide(
        AD.add(
          AD.add(AD.multiply(b0, P0[0]), AD.multiply(b1, A[0])),
          AD.multiply(b2, P2[0]),
        ),
        den,
      ),
      AD.divide(
        AD.add(
          AD.add(AD.multiply(b0, P0[1]), AD.multiply(b1, A[1])),
          AD.multiply(b2, P2[1]),
        ),
        den,
      ),
    ];
    const R: IAutoMovieConicFieldJet.IJet = AD.sqrt(
      AD.add(AD.multiply(B[0], B[0]), AD.multiply(B[1], B[1])),
    );
    const Phi: IAutoMovieConicFieldJet.IJet = phaseJet(B);
    const pt: number = Phi[2];
    if (pt <= 0) return null;
    const tp: number = 1 / pt;
    const ts: number = -Phi[1] / pt;
    const tpp: number = -Phi[5] * tp * tp * tp;
    const tsp: number = -(Phi[4] + Phi[5] * ts) * tp * tp;
    const tss: number = -(Phi[3] + 2 * Phi[4] * ts + Phi[5] * ts * ts) / pt;
    return {
      point: [CHAIN_RAY_HIT.x, CHAIN_RAY_HIT.y],
      radial: [
        R[0],
        R[1] + R[2] * ts,
        R[2] * tp,
        R[3] + 2 * R[4] * ts + R[5] * ts * ts + R[2] * tss,
        (R[4] + R[5] * ts) * tp + R[2] * tsp,
        R[5] * tp * tp + R[2] * tpp,
      ],
      sided: CHAIN_RAY_HIT.sided,
    };
  };
  return { success: true, value };
}

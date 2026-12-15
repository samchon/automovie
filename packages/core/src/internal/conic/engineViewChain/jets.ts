import type {
  IAutoMovieConicFieldJet,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { AD } from "../engineConicFieldJet/AD";
import { CHAIN_RAY_HIT } from "./CHAIN_RAY_HIT";
import type { ICompiledChainSection } from "./ICompiledChainSection";
import type { IJetsPiece } from "./IJetsPiece";
import { compileChainField } from "./compileChainField";
import { crossJet } from "./crossJet";
import { locateCompiledArc } from "./locateCompiledArc";
import { phaseJet } from "./phaseJet";
import { solveCompiledArcRay } from "./solveCompiledArcRay";

const TWO_PI: number = 2 * Math.PI;

function isFiniteStationOnlyJet(jet: IAutoMovieConicFieldJet.IJet): boolean {
  return (
    jet[2] === 0 &&
    jet[4] === 0 &&
    jet[5] === 0 &&
    Number.isFinite(jet[0]) &&
    Number.isFinite(jet[1]) &&
    Number.isFinite(jet[3])
  );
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
  const compiledResult: IAutoMovieResult<
    ICompiledChainSection,
    IAutoMovieGeometryError,
    null
  > = compileChainField(input);
  if (!compiledResult.success) return compiledResult;
  const compiled: ICompiledChainSection = compiledResult.value;
  const K: number = compiled.count;
  const first: number = compiled.first;
  const spanStart: Float64Array = compiled.spanStart;

  let stationOnly: boolean = true;
  for (let j: number = 0; j < K; ++j) {
    const pt: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] =
      input.points[j]!;
    const tg: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] =
      input.tangents[j]!;
    if (
      !isFiniteStationOnlyJet(pt[0]) ||
      !isFiniteStationOnlyJet(pt[1]) ||
      !isFiniteStationOnlyJet(tg[0]) ||
      !isFiniteStationOnlyJet(tg[1]) ||
      !isFiniteStationOnlyJet(input.shoulders[j]!)
    ) {
      stationOnly = false;
      break;
    }
  }

  if (stationOnly) {
    // Prepare station-only piece jets `[v, dv/ds, d2v/ds2]` directly in scalar
    // registers into a single packed Float64Array(21 * K), avoiding intermediate
    // AD jet tuples and 21 separate typed-array allocations while preserving
    // exact IEEE-754 operation parity with AD.
    const data: Float64Array = new Float64Array(21 * K);
    for (let j: number = 0; j < K; ++j) {
      const k: number = j + 1 === K ? 0 : j + 1;
      const P0: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] =
        input.points[j]!;
      const T0: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] =
        input.tangents[j]!;
      const P2: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] =
        input.points[k]!;
      const T2: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] =
        input.tangents[k]!;
      const sh: IAutoMovieConicFieldJet.IJet = input.shoulders[j]!;

      const x0_0: number = P0[0][0];
      const x0_1: number = P0[0][1];
      const x0_3: number = P0[0][3];
      const y0_0: number = P0[1][0];
      const y0_1: number = P0[1][1];
      const y0_3: number = P0[1][3];
      const t0x_0: number = T0[0][0];
      const t0x_1: number = T0[0][1];
      const t0x_3: number = T0[0][3];
      const t0y_0: number = T0[1][0];
      const t0y_1: number = T0[1][1];
      const t0y_3: number = T0[1][3];
      const x2_0: number = P2[0][0];
      const x2_1: number = P2[0][1];
      const x2_3: number = P2[0][3];
      const y2_0: number = P2[1][0];
      const y2_1: number = P2[1][1];
      const y2_3: number = P2[1][3];
      const t2x_0: number = T2[0][0];
      const t2x_1: number = T2[0][1];
      const t2x_3: number = T2[0][3];
      const t2y_0: number = T2[1][0];
      const t2y_1: number = T2[1][1];
      const t2y_3: number = T2[1][3];

      const dx0: number = x2_0 - x0_0;
      const dx1: number = x2_1 - x0_1;
      const dx3: number = x2_3 - x0_3;
      const dy0: number = y2_0 - y0_0;
      const dy1: number = y2_1 - y0_1;
      const dy3: number = y2_3 - y0_3;

      const num0: number = dx0 * t2y_0 - dy0 * t2x_0;
      const num1: number =
        dx1 * t2y_0 + dx0 * t2y_1 - (dy1 * t2x_0 + dy0 * t2x_1);
      const num3: number =
        dx3 * t2y_0 +
        2 * dx1 * t2y_1 +
        dx0 * t2y_3 -
        (dy3 * t2x_0 + 2 * dy1 * t2x_1 + dy0 * t2x_3);

      const den0: number = t0x_0 * t2y_0 - t0y_0 * t2x_0;
      const den1: number =
        t0x_1 * t2y_0 + t0x_0 * t2y_1 - (t0y_1 * t2x_0 + t0y_0 * t2x_1);
      const den3: number =
        t0x_3 * t2y_0 +
        2 * t0x_1 * t2y_1 +
        t0x_0 * t2y_3 -
        (t0y_3 * t2x_0 + 2 * t0y_1 * t2x_1 + t0y_0 * t2x_3);

      const a0: number = num0 / den0;
      const a1: number = (num1 - a0 * den1) / den0;
      const a3: number = (num3 - 2 * a1 * den1 - a0 * den3) / den0;

      const sh0: number = sh[0];
      const sh1: number = sh[1];
      const sh3: number = sh[3];
      const omsh0: number = 1 - sh0;
      const omsh1: number = 0 - sh1;
      const omsh3: number = 0 - sh3;
      const wj0: number = sh0 / omsh0;
      const wj1: number = (sh1 - wj0 * omsh1) / omsh0;
      const wj3: number = (sh3 - 2 * wj1 * omsh1 - wj0 * omsh3) / omsh0;

      const base: number = j * 21;
      data[base] = x0_0;
      data[base + 1] = x0_1;
      data[base + 2] = x0_3;
      data[base + 3] = y0_0;
      data[base + 4] = y0_1;
      data[base + 5] = y0_3;
      data[base + 6] = x0_0 + a0 * t0x_0;
      data[base + 7] = x0_1 + (a1 * t0x_0 + a0 * t0x_1);
      data[base + 8] = x0_3 + (a3 * t0x_0 + 2 * a1 * t0x_1 + a0 * t0x_3);
      data[base + 9] = y0_0 + a0 * t0y_0;
      data[base + 10] = y0_1 + (a1 * t0y_0 + a0 * t0y_1);
      data[base + 11] = y0_3 + (a3 * t0y_0 + 2 * a1 * t0y_1 + a0 * t0y_3);
      data[base + 12] = x2_0;
      data[base + 13] = x2_1;
      data[base + 14] = x2_3;
      data[base + 15] = y2_0;
      data[base + 16] = y2_1;
      data[base + 17] = y2_3;
      data[base + 18] = wj0;
      data[base + 19] = wj1;
      data[base + 20] = wj3;
    }

    let cursor: number = 0;
    const value: (phi: number) => IAutoMovieViewChain.IReading | null = (
      phi: number,
    ): IAutoMovieViewChain.IReading | null => {
      let phaseOffset: number = (phi - first) % TWO_PI;
      if (phaseOffset < 0) phaseOffset += TWO_PI;
      const p: number = first + phaseOffset;
      cursor = locateCompiledArc(spanStart, K, p, cursor);
      if (!solveCompiledArcRay(compiled, cursor, p, Math.cos(p), Math.sin(p)))
        return null;
      const base: number = CHAIN_RAY_HIT.index * 21;
      const t: number = CHAIN_RAY_HIT.t;
      const u: number = 1 - t;

      // Basis jets over (s, t).
      const b0_0: number = u * u;
      const b0_2: number = -u + -u;
      const b0_5: number = 2;

      const ut0: number = u * t;
      const ut2: number = -t + u;
      const ut5: number = -2;

      const wj0: number = data[base + 18]!;
      const wj1: number = data[base + 19]!;
      const wj3: number = data[base + 20]!;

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
      const px0: number = data[base]!;
      const px1: number = data[base + 1]!;
      const px3: number = data[base + 2]!;
      const axj0: number = data[base + 6]!;
      const axj1: number = data[base + 7]!;
      const axj3: number = data[base + 8]!;
      const qx0: number = data[base + 12]!;
      const qx1: number = data[base + 13]!;
      const qx3: number = data[base + 14]!;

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
      const py0: number = data[base + 3]!;
      const py1: number = data[base + 4]!;
      const py3: number = data[base + 5]!;
      const ayj0: number = data[base + 9]!;
      const ayj1: number = data[base + 10]!;
      const ayj3: number = data[base + 11]!;
      const qy0: number = data[base + 15]!;
      const qy1: number = data[base + 16]!;
      const qy3: number = data[base + 17]!;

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
  // Adjacent arcs share an endpoint. Snapshot it once for both phase readers.
  const points: IAutoMovieViewChain.IFieldInput["points"] = input.points.map(
    ([x, y]): [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] => [
      [...x],
      [...y],
    ],
  );
  const pieces: IJetsPiece[] = new Array<IJetsPiece>(K);
  for (let j: number = 0; j < K; ++j) {
    const k: number = j + 1 === K ? 0 : j + 1;
    const P0: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] =
      points[j]!;
    const T0: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] =
      input.tangents[j]!;
    const P2: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] =
      points[k]!;
    const T2: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] =
      input.tangents[k]!;
    const d: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] = [
      AD.subtract(P2[0], P0[0]),
      AD.subtract(P2[1], P0[1]),
    ];
    const a: IAutoMovieConicFieldJet.IJet = AD.divide(
      crossJet(d, T2),
      crossJet(T0, T2),
    );
    const A: [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] = [
      AD.add(P0[0], AD.multiply(a, T0[0])),
      AD.add(P0[1], AD.multiply(a, T0[1])),
    ];
    const w: IAutoMovieConicFieldJet.IJet = AD.divide(
      input.shoulders[j]!,
      AD.subtract(AD.constant(1), input.shoulders[j]!),
    );
    pieces[j] = { P0, A, P2, w };
  }

  let cursor: number = 0;
  const value: (phi: number) => IAutoMovieViewChain.IReading | null = (
    phi: number,
  ): IAutoMovieViewChain.IReading | null => {
    let phaseOffset: number = (phi - first) % TWO_PI;
    if (phaseOffset < 0) phaseOffset += TWO_PI;
    const p: number = first + phaseOffset;
    cursor = locateCompiledArc(spanStart, K, p, cursor);
    if (!solveCompiledArcRay(compiled, cursor, p, Math.cos(p), Math.sin(p)))
      return null;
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

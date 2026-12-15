import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import type { ChainScalarJet1 } from "./ChainScalarJet1";
import type { IChainFieldInput1 } from "./IChainFieldInput1";
import type { ICompiledChainSection } from "./ICompiledChainSection";
import type { IPreparedChainJet1 } from "./IPreparedChainJet1";
import { compileChainSection } from "./compileChainSection";
import { of } from "./of";

function primal1(input: IChainFieldInput1): IAutoMovieViewChain.IInput {
  const K: number = input.points.length;
  const points: AutoMovieVector2Tuple[] = new Array<AutoMovieVector2Tuple>(K);
  const tangents: AutoMovieVector2Tuple[] = new Array<AutoMovieVector2Tuple>(
    input.tangents.length,
  );
  const shoulders: number[] = new Array<number>(input.shoulders.length);
  for (let i: number = 0; i < K; ++i) {
    const p: readonly [ChainScalarJet1, ChainScalarJet1] = input.points[i]!;
    points[i] = [p[0][0], p[1][0]];
  }
  for (let i: number = 0; i < input.tangents.length; ++i) {
    const t: readonly [ChainScalarJet1, ChainScalarJet1] = input.tangents[i]!;
    tangents[i] = [t[0][0], t[1][0]];
  }
  for (let i: number = 0; i < input.shoulders.length; ++i) {
    shoulders[i] = input.shoulders[i]![0];
  }
  return { points, tangents, shoulders };
}

/**
 * Prepare flat SoA station-only first-order (`D1`) arc jets for one chain
 * station, or return the chain's geometry fault.
 */
export function prepareChainJet1(
  input: IChainFieldInput1,
): IAutoMovieResult<IPreparedChainJet1, IAutoMovieGeometryError, null> {
  const section: IAutoMovieViewChain.ISection = of(primal1(input));
  if (section.fault !== null) return refuseGeometry("surface", section.fault);
  const compiled: ICompiledChainSection = compileChainSection(section)!;
  const K: number = input.points.length;
  const p0x0: Float64Array = new Float64Array(K);
  const p0x1: Float64Array = new Float64Array(K);
  const p0y0: Float64Array = new Float64Array(K);
  const p0y1: Float64Array = new Float64Array(K);
  const ax0: Float64Array = new Float64Array(K);
  const ax1: Float64Array = new Float64Array(K);
  const ay0: Float64Array = new Float64Array(K);
  const ay1: Float64Array = new Float64Array(K);
  const p2x0: Float64Array = new Float64Array(K);
  const p2x1: Float64Array = new Float64Array(K);
  const p2y0: Float64Array = new Float64Array(K);
  const p2y1: Float64Array = new Float64Array(K);
  const w0: Float64Array = new Float64Array(K);
  const w1: Float64Array = new Float64Array(K);

  for (let j: number = 0; j < K; ++j) {
    const k: number = (j + 1) % K;
    const P0: readonly [ChainScalarJet1, ChainScalarJet1] = input.points[j]!;
    const T0: readonly [ChainScalarJet1, ChainScalarJet1] = input.tangents[j]!;
    const P2: readonly [ChainScalarJet1, ChainScalarJet1] = input.points[k]!;
    const T2: readonly [ChainScalarJet1, ChainScalarJet1] = input.tangents[k]!;
    const sh: ChainScalarJet1 = input.shoulders[j]!;

    const x0_0: number = P0[0][0];
    const x0_1: number = P0[0][1];
    const y0_0: number = P0[1][0];
    const y0_1: number = P0[1][1];
    const t0x_0: number = T0[0][0];
    const t0x_1: number = T0[0][1];
    const t0y_0: number = T0[1][0];
    const t0y_1: number = T0[1][1];
    const x2_0: number = P2[0][0];
    const x2_1: number = P2[0][1];
    const y2_0: number = P2[1][0];
    const y2_1: number = P2[1][1];
    const t2x_0: number = T2[0][0];
    const t2x_1: number = T2[0][1];
    const t2y_0: number = T2[1][0];
    const t2y_1: number = T2[1][1];

    const dx0: number = x2_0 - x0_0;
    const dx1: number = x2_1 - x0_1;
    const dy0: number = y2_0 - y0_0;
    const dy1: number = y2_1 - y0_1;

    const num0: number = dx0 * t2y_0 - dy0 * t2x_0;
    const num1: number =
      dx1 * t2y_0 + dx0 * t2y_1 - (dy1 * t2x_0 + dy0 * t2x_1);
    const den0: number = t0x_0 * t2y_0 - t0y_0 * t2x_0;
    const den1: number =
      t0x_1 * t2y_0 + t0x_0 * t2y_1 - (t0y_1 * t2x_0 + t0y_0 * t2x_1);

    const a0: number = num0 / den0;
    const a1: number = (num1 - a0 * den1) / den0;

    p0x0[j] = x0_0;
    p0x1[j] = x0_1;
    p0y0[j] = y0_0;
    p0y1[j] = y0_1;
    ax0[j] = x0_0 + a0 * t0x_0;
    ax1[j] = x0_1 + (a1 * t0x_0 + a0 * t0x_1);
    ay0[j] = y0_0 + a0 * t0y_0;
    ay1[j] = y0_1 + (a1 * t0y_0 + a0 * t0y_1);
    p2x0[j] = x2_0;
    p2x1[j] = x2_1;
    p2y0[j] = y2_0;
    p2y1[j] = y2_1;

    const sh0: number = sh[0];
    const sh1: number = sh[1];
    const omsh0: number = 1 - sh0;
    const omsh1: number = 0 - sh1;
    const wj0: number = sh0 / omsh0;
    w0[j] = wj0;
    w1[j] = (sh1 - wj0 * omsh1) / omsh0;
  }

  return {
    success: true,
    value: {
      compiled,
      p0x0,
      p0x1,
      p0y0,
      p0y1,
      ax0,
      ax1,
      ay0,
      ay1,
      p2x0,
      p2x1,
      p2y0,
      p2y1,
      w0,
      w1,
    },
  };
}

import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { ChainScalarJet1 } from "./ChainScalarJet1";
import type { IChainFieldInput1 } from "./IChainFieldInput1";
import type { ICompiledChainSection } from "./ICompiledChainSection";
import type { IPreparedChainJet1 } from "./IPreparedChainJet1";
import { compileChainField } from "./compileChainField";

/**
 * Prepare packed station-only first-order (`D1`) arc jets for one chain
 * station in a single contiguous `Float64Array(14 * K)` buffer, or return the
 * chain's geometry fault.
 */
export function prepareChainJet1(
  input: IChainFieldInput1,
): IAutoMovieResult<IPreparedChainJet1, IAutoMovieGeometryError, null> {
  const compiledResult: IAutoMovieResult<
    ICompiledChainSection,
    IAutoMovieGeometryError,
    null
  > = compileChainField(input);
  if (!compiledResult.success) return compiledResult;
  const compiled: ICompiledChainSection = compiledResult.value;
  const K: number = compiled.count;
  const data: Float64Array = new Float64Array(14 * K);

  for (let j: number = 0; j < K; ++j) {
    const k: number = j + 1 === K ? 0 : j + 1;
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

    const sh0: number = sh[0];
    const sh1: number = sh[1];
    const omsh0: number = 1 - sh0;
    const omsh1: number = 0 - sh1;
    const wj0: number = sh0 / omsh0;

    const base: number = j * 14;
    data[base] = x0_0;
    data[base + 1] = x0_1;
    data[base + 2] = y0_0;
    data[base + 3] = y0_1;
    data[base + 4] = x0_0 + a0 * t0x_0;
    data[base + 5] = x0_1 + (a1 * t0x_0 + a0 * t0x_1);
    data[base + 6] = y0_0 + a0 * t0y_0;
    data[base + 7] = y0_1 + (a1 * t0y_0 + a0 * t0y_1);
    data[base + 8] = x2_0;
    data[base + 9] = x2_1;
    data[base + 10] = y2_0;
    data[base + 11] = y2_1;
    data[base + 12] = wj0;
    data[base + 13] = (sh1 - wj0 * omsh1) / omsh0;
  }

  return {
    success: true,
    value: {
      compiled,
      data,
    },
  };
}

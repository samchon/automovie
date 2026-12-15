import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { CHAIN_RAY_HIT } from "./CHAIN_RAY_HIT";
import type { IChainFieldInput1 } from "./IChainFieldInput1";
import type { IChainReading1 } from "./IChainReading1";
import type { ICompiledChainSection } from "./ICompiledChainSection";
import type { IPreparedChainJet1 } from "./IPreparedChainJet1";
import { evaluateChainJet1AtHit } from "./evaluateChainJet1AtHit";
import { locateCompiledArc } from "./locateCompiledArc";
import { prepareChainJet1 } from "./prepareChainJet1";
import { solveCompiledArcRay } from "./solveCompiledArcRay";

const TWO_PI: number = 2 * Math.PI;
const JET1_SCRATCH: Float64Array = new Float64Array(3);

/**
 * Prepare a first-order (`D1`) view-chain reader at one station.
 *
 * Computes `[R, dR/ds, dR/dphi]` in scalar registers without Hessian terms or
 * temporary jet allocations, matching the first three components of `jets`.
 */
export function jet1(
  input: IChainFieldInput1,
): IAutoMovieResult<
  (phi: number) => IChainReading1 | null,
  IAutoMovieGeometryError,
  null
> {
  const prepared: IAutoMovieResult<
    IPreparedChainJet1,
    IAutoMovieGeometryError,
    null
  > = prepareChainJet1(input);
  if (!prepared.success) return prepared;
  const pieces: IPreparedChainJet1 = prepared.value;
  const compiled: ICompiledChainSection = pieces.compiled;
  const first: number = compiled.first;
  const count: number = compiled.count;
  const spanStart: Float64Array = compiled.spanStart;
  let cursor: number = 0;

  const value: (phi: number) => IChainReading1 | null = (
    phi: number,
  ): IChainReading1 | null => {
    let offset: number = (phi - first) % TWO_PI;
    if (offset < 0) offset += TWO_PI;
    const p: number = first + offset;
    cursor = locateCompiledArc(spanStart, count, p, cursor);
    if (!solveCompiledArcRay(compiled, cursor, p, Math.cos(p), Math.sin(p)))
      return null;
    if (!evaluateChainJet1AtHit(pieces, JET1_SCRATCH, 0)) return null;
    return {
      point: [CHAIN_RAY_HIT.x, CHAIN_RAY_HIT.y],
      radial: [JET1_SCRATCH[0]!, JET1_SCRATCH[1]!, JET1_SCRATCH[2]!],
      sided: CHAIN_RAY_HIT.sided,
    };
  };
  return { success: true, value };
}

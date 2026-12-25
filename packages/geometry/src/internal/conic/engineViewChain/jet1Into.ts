import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import * as AutoMovieGeometryConicOperations from "../../../operations/AutoMovieGeometryConicOperations";
import type { IChainFieldInput1 } from "./IChainFieldInput1";
import type { IPreparedChainJet1 } from "./IPreparedChainJet1";
import { evaluateChainJet1AtHit } from "./evaluateChainJet1AtHit";
import { prepareChainJet1 } from "./prepareChainJet1";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

const CHAIN_RAY_HIT = AutoMovieGeometryConicOperations.CHAIN_RAY_HIT;
type ICompiledChainSection = AutoMovieGeometryConicOperations.ICompiledChainSection;
const locateCompiledArc = AutoMovieGeometryConicOperations.locateCompiledArc;
const solveCompiledArcRay = AutoMovieGeometryConicOperations.solveCompiledArcRay;

const TWO_PI: number = 2 * Math.PI;

/**
 * Zero-allocation first-order (`D1`) view-chain reader writing
 * `[px, py, R, dR/ds, dR/dphi]` into `out[offset .. offset + 4]`.
 *
 * Returns `false` where `read` yields none or the phase speed `dPhi/dt <= 0`.
 */
export function jet1Into(
  input: IChainFieldInput1,
): IAutoMovieResult<
  (phi: number, out: Float64Array, offset: number) => boolean,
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

  const value: (phi: number, out: Float64Array, offset: number) => boolean = (
    phi: number,
    out: Float64Array,
    offset: number,
  ): boolean => {
    let phaseOffset: number = (phi - first) % TWO_PI;
    if (phaseOffset < 0) phaseOffset += TWO_PI;
    const p: number = first + phaseOffset;
    cursor = locateCompiledArc(spanStart, count, p, cursor);
    if (!solveCompiledArcRay(compiled, cursor, p, cosBinary64(p), sinBinary64(p)))
      return false;
    if (!evaluateChainJet1AtHit(pieces, out, offset + 2)) return false;
    out[offset] = CHAIN_RAY_HIT.x;
    out[offset + 1] = CHAIN_RAY_HIT.y;
    return true;
  };
  return { success: true, value };
}

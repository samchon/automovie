import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { CHAIN_RAY_HIT } from "./CHAIN_RAY_HIT";
import type { IChainFieldInput1 } from "./IChainFieldInput1";
import type { IPreparedChainJet1 } from "./IPreparedChainJet1";
import { evaluateChainJet1AtHit } from "./evaluateChainJet1AtHit";
import { prepareChainJet1 } from "./prepareChainJet1";
import { solveChainRay } from "./solveChainRay";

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
  const value: (phi: number, out: Float64Array, offset: number) => boolean = (
    phi: number,
    out: Float64Array,
    offset: number,
  ): boolean => {
    if (!solveChainRay(pieces.compiled, phi)) return false;
    if (!evaluateChainJet1AtHit(pieces, out, offset + 2)) return false;
    out[offset] = CHAIN_RAY_HIT.x;
    out[offset + 1] = CHAIN_RAY_HIT.y;
    return true;
  };
  return { success: true, value };
}

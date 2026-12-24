
import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import { admitLayerStation } from "./admitLayerStation";
import { locateLayerBracket } from "./locateLayerBracket";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

/**
 * Find the layers bracketing a station.
 *
 * Throws outside the chain.
 */
export function readLoftChainLayerBracket(
  chain: IAutoMovieLoftChain,
  s: number,
): [number, number] {
  const admitted: ReturnType<typeof admitLayerStation> = admitLayerStation(
    chain,
    s,
  );
  if (!admitted.success) throw new Error(readGeometryFailureReason(admitted));

  return locateLayerBracket(chain.layers, s);
}

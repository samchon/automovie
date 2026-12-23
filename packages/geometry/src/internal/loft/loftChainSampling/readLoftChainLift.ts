
import { hermite } from "./hermite";
import { liftArrays } from "./liftArrays";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

/** Interpolate a chain's lift at a station, or `null` without lift. */
export function readLoftChainLift(
  chain: IAutoMovieLoftChain,
  s: number,
  bracket?: readonly [number, number],
): number[] | null {
  if (
    !chain.layers.some(
      (l: IAutoMovieLoftChain.ILayer): boolean => l.lift !== undefined,
    )
  )
    return null;
  return hermite(chain, s, false, liftArrays, bracket);
}

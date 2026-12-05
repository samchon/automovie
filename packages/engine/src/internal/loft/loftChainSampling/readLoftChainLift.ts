import type { IAutoMovieLoftChain } from "@automovie/interface";

import { hermite } from "./hermite";

/** Interpolate a chain's lift at a station, or `null` without lift. */
export function readLoftChainLift(chain: IAutoMovieLoftChain, s: number): number[] | null {
  if (
    !chain.layers.some(
      (l: IAutoMovieLoftChain.ILayer): boolean => l.lift !== undefined,
    )
  )
    return null;
  return hermite(chain, s, false, liftArrays);
}

/** Values and slopes of a layer's lift, zero where it has none. */
function liftArrays(
  layer: IAutoMovieLoftChain.ILayer,
): [readonly number[], readonly number[]] {
  if (layer.lift !== undefined) return [layer.lift, layer.liftSlopes!];
  const zero: number[] = new Array<number>(
    layer.coefficients.length / 2,
  ).fill(0);
  return [zero, zero];
}

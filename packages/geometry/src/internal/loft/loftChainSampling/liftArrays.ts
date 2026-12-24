import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";


/** Values and slopes of a layer's lift, zero where it has none. */
export function liftArrays(
  layer: IAutoMovieLoftChain.ILayer,
): [readonly number[], readonly number[]] {
  if (layer.lift !== undefined) return [layer.lift, layer.liftSlopes!];
  const zero: number[] = new Array<number>(
    layer.coefficients.length / 2,
  ).fill(0);
  return [zero, zero];
}

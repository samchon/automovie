import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";


/** Values and slopes of a layer's section coefficients. */
export function sectionArrays(
  layer: IAutoMovieLoftChain.ILayer,
): [readonly number[], readonly number[]] {
  return [layer.coefficients, layer.slopes];
}

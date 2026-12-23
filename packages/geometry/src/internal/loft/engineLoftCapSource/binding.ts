import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";


/**
 * Key a layer's exact compatibility, frame and lift numbers.
 *
 * Source callbacks are bound separately.
 */
export function binding(layer: IAutoMovieLoftChain.ILayer): string {
  return JSON.stringify([
    layer.y,
    layer.coefficients,
    layer.slopes,
    layer.curvatures,
    layer.frame,
    layer.frameSlopes,
    layer.frameCurvatures,
    layer.lift,
    layer.liftSlopes,
    layer.liftCurvatures,
    layer.sectionSource,
  ]);
}

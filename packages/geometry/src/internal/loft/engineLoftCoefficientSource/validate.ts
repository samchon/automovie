import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftCoefficientSource } from "../../../geometry/loft/IAutoMovieLoftCoefficientSource";


/**
 * Require present interpolation metadata to be complete.
 *
 * It must carry its map and matching derivative widths.
 */
export function validate(layer: IAutoMovieLoftChain.ILayer): void {
  const source: IAutoMovieLoftCoefficientSource.ISource | undefined =
    layer.coefficientSource;
  if (
    source !== undefined &&
    (source.parameter === undefined ||
      source.slopes.length !== layer.coefficients.length ||
      source.curvatures.length !== layer.coefficients.length)
  )
    throw new Error(
      `coefficient source at station ${layer.y} has invalid parameter data`,
    );
}

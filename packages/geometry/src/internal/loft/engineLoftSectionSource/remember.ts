import type {
  IAutoMovieLoftSectionSourceBinding,
} from "../../../geometry/loft/IAutoMovieLoftSectionSourceBinding";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";


/**
 * Snapshot a layer's compatibility values as a source binding.
 *
 * No missing physical jet is invented.
 */
export function remember(
  layer: IAutoMovieLoftChain.ILayer,
  unavailable: string | null,
): IAutoMovieLoftSectionSourceBinding {
  return {
    station: layer.y,
    value: [...layer.coefficients],
    slope: [...layer.slopes],
    curvature: layer.curvatures === undefined ? null : [...layer.curvatures],
    unavailable,
  };
}

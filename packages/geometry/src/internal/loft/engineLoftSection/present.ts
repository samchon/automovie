import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";


/** Tell whether a chain carries any explicit section source. */
export function present(chain: IAutoMovieLoftChain): boolean {
  return (
    chain.nativeSource !== undefined ||
    chain.sectionSpans !== undefined ||
    chain.layers.some(
      (layer: IAutoMovieLoftChain.ILayer): boolean =>
        layer.sectionSource !== undefined,
    )
  );
}

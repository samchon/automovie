import type { IAutoMovieLoftChain } from "@automovie/interface";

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

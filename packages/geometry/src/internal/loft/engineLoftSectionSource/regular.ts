
import { find } from "./find";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionSource } from "../../../geometry/loft/IAutoMovieLoftSectionSource";

/** Tell whether every layer has a section source or available view row. */
export function regular(chain: IAutoMovieLoftChain): boolean {
  const source: IAutoMovieLoftSectionSource.ISource | undefined =
    chain.nativeSource;
  if (source === undefined) return true;
  return chain.layers.every(
    (layer: IAutoMovieLoftChain.ILayer, index: number): boolean =>
      layer.sectionSource !== undefined ||
      (source.rows[index]?.station === layer.y
        ? source.rows[index]!.unavailable === null
        : find(source.rows, layer.y)?.unavailable === null),
  );
}

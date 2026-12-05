import type { IAutoMovieLoftChain, IAutoMovieLoftSectionSource } from "@automovie/interface";

import { find } from "./find";

/**
 * Tell whether every layer has a section source or matching view row.
 *
 * Throws for a malformed native availability record.
 */
export function regular(chain: IAutoMovieLoftChain): boolean {
  const source: IAutoMovieLoftSectionSource.ISource | undefined =
    chain.nativeSource;
  if (source === undefined) return true;
  if (source === null || source.kind !== "view")
    throw new Error("The present native availability record is malformed.");
  return chain.layers.every(
    (layer: IAutoMovieLoftChain.ILayer, index: number): boolean =>
      layer.sectionSource !== undefined ||
      (source.rows[index]?.station === layer.y
        ? source.rows[index]!.unavailable === null
        : find(source.rows, layer.y)?.unavailable === null),
  );
}

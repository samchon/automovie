import type { IAutoMovieLoftChain, IAutoMovieLoftSectionSource } from "@automovie/interface";

import { fits } from "./fits";
import { family } from "./family";
import { same } from "./same";

/**
 * Read a layer's admitted section endpoint.
 *
 * Returns `null` without a source.
 */
export function endpoint(
  layer: IAutoMovieLoftChain.ILayer,
  expectedWidth?: number,
): IAutoMovieLoftSectionSource.IEndpoint | null {
  const source: IAutoMovieLoftSectionSource.IEndpoint | undefined =
    layer.sectionSource;
  if (source === undefined) return null;
  if (
    source === null ||
    source.kind !== "endpoint" ||
    !fits(layer, source.binding, expectedWidth) ||
    !same(source.field, source.snapshot) ||
    !family(source.field)
  )
    throw new Error(
      `The present native boundary at station ${layer.y} is stale or malformed.`,
    );
  return source;
}

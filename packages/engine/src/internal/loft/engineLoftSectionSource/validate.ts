import type { IAutoMovieLoftChain, IAutoMovieLoftSectionSource, IAutoMovieLoftSectionSourceBinding } from "@automovie/interface";

import { endpoint } from "./endpoint";
import { fits } from "./fits";
import { find } from "./find";

/**
 * Validate a layer span's section endpoints.
 *
 * Returns the chain's native source, or `null` without one.
 */
export function validate(
  chain: IAutoMovieLoftChain,
  lo: number,
  hi: number,
): IAutoMovieLoftSectionSource.ISource | null {
  const source: IAutoMovieLoftSectionSource.ISource | undefined =
    chain.nativeSource;
  for (const index of [lo, hi])
    endpoint(chain.layers[index]!, 2 * chain.order);
  if (source === undefined) return null;
  if (
    source === null ||
    source.kind !== "view" ||
    source.data === null ||
    source.data?.kind !== "view" ||
    chain.basis !== "spline" ||
    chain.rule !== "polar"
  )
    throw new Error(
      `The present native source of ${chain.name} is malformed or has a changed basis/rule.`,
    );
  for (const index of [lo, hi]) {
    const layer: IAutoMovieLoftChain.ILayer = chain.layers[index]!;
    if (layer.sectionSource !== undefined) continue;
    const binding: IAutoMovieLoftSectionSourceBinding | null = find(
      source.rows,
      layer.y,
    );
    if (binding === null || !fits(layer, binding, 2 * chain.order))
      throw new Error(
        `Native compatibility rows of ${chain.name} at ${layer.y} were rewritten without re-expressing their source.`,
      );
  }
  return source;
}

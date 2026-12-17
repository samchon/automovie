import type { IAutoMovieViewPart } from "@automovie/interface";

import type { IHumanNativeSourceSpec } from "./IHumanNativeSourceSpec";

/**
 * Read an exact named source; a missing twin never borrows the primary.
 */
export function readNamedHumanNativeSource(
  spec: IHumanNativeSourceSpec,
  name: string,
): IAutoMovieViewPart {
  const source: IAutoMovieViewPart | undefined = spec.sources.get(name);
  if (source === undefined || source.name !== name)
    throw new Error("native authority named source unavailable: " + name);
  return source;
}

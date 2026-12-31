import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { Surface } from "./Surface";

/** Add local contact sites to a leaf, keeping its own. */
export function withSites<P extends IAutoMoviePartLeaf>(
  leaf: P,
  sites: Readonly<Record<string, Surface>>,
): P {
  return { ...leaf, sites: { ...leaf.sites, ...sites } };
}

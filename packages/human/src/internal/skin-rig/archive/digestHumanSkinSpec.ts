import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { IHumanSkinPreparationSpec } from "./IHumanSkinPreparationSpec";

/**
 * Name a prepared skin by its whole input, before the figure is constructed.
 *
 * The store that keeps the archive adds the program that prepared it.
 */
export function digestHumanSkinSpec(spec: IHumanSkinPreparationSpec): string {
  return AutoMovieGeometryPlainContentOperations.digestPlainContent({
    builder: "AutoMovieHumanPreparedSkin.prepareSpec",
    ...spec,
    includeCoordinates: spec.includeCoordinates !== false,
  });
}

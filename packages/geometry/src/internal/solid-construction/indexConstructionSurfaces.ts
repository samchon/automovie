import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";


/** A repeated name cannot identify a unique chart authority. */
export function indexConstructionSurfaces(
  surfaces: readonly IAutoMovieSolidSurface[],
): ReadonlyMap<string, IAutoMovieSolidSurface | null> {
  const index: Map<string, IAutoMovieSolidSurface | null> = new Map();
  for (const surface of surfaces) {
    const name: string = surface.name;
    index.set(name, index.has(name) ? null : surface);
  }
  return index;
}

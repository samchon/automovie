import type { IAutoMovieSolidAtlas } from "../../geometry/solid/IAutoMovieSolidAtlas";
import type { IAutoMovieSolidHost } from "../../geometry/solid/IAutoMovieSolidHost";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";


export function solidIntersectionTraceAtlas(
  host: IAutoMovieSolidHost,
): IAutoMovieSolidAtlas {
  if (host.type === "atlas") return host.atlas;
  const surface: IAutoMovieSolidSurface = host.surface;
  return {
    name: surface.name,
    faces: [surface],
    kept: () => ({ success: true, value: true }),
    across: () => ({ success: true, value: null }),
  };
}

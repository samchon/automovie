import type {
  IAutoMovieSolidAtlas,
  IAutoMovieSolidHost,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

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

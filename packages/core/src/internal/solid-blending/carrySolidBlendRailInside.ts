import type { IAutoMovieSolidSurface } from "@automovie/interface";

export function carrySolidBlendRailInside(
  surface: IAutoMovieSolidSurface,
  [low, high]: [number, number],
): boolean {
  return (
    surface.domain === undefined ||
    (low >= surface.domain[0] && high <= surface.domain[1])
  );
}

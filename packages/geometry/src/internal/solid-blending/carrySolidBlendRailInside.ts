import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";


export function carrySolidBlendRailInside(
  surface: IAutoMovieSolidSurface,
  [low, high]: [number, number],
): boolean {
  return (
    surface.domain === undefined ||
    (low >= surface.domain[0] && high <= surface.domain[1])
  );
}

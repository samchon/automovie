import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";


export function solidDomainContains(
  surface: IAutoMovieSolidSurface,
  u: number,
): boolean {
  const bounds: [number, number] | undefined = surface.domain;
  return bounds === undefined || (u >= bounds[0] && u <= bounds[1]);
}

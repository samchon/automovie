import type { IAutoMovieSolidSurface } from "@automovie/interface";

export function solidDomainContains(
  surface: IAutoMovieSolidSurface,
  u: number,
): boolean {
  const bounds: [number, number] | undefined = surface.domain;
  return bounds === undefined || (u >= bounds[0] && u <= bounds[1]);
}

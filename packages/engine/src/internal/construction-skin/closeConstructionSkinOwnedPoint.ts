import type { IAutoMovieSolidSurface } from "@automovie/interface";

/**
 * Replay an owned original tip through its value owner.
 *
 * No physical jet is invented for it.
 */
export function closeConstructionSkinOwnedPoint(
  surface: IAutoMovieSolidSurface,
  station: number,
): [number, number, number] {
  if (surface.point === undefined)
    throw new Error(
      "An owned original cap requires its surface Point0 reader.",
    );
  return surface.point(station, 0);
}

import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/**
 * Replay an owned original tip through its value owner.
 *
 * No physical jet is invented for it.
 */
export function closeConstructionSkinOwnedPoint(
  surface: IAutoMovieSolidSurface,
  station: number,
): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> {
  const read: IAutoMovieSolidSurface["point"] = surface.point;
  if (read === undefined)
    return refuseGeometry(
      "surface",
      "An owned original cap requires its surface Point0 reader.",
      { path: "$input.surface.point", value: surface.name },
    );
  return read.call(surface, station, 0);
}

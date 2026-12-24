import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieRigFreedom,
} from "@automovie/interface";

import type { IComfortUse } from "./IComfortUse";
import { coordinateFreedomOf } from "./coordinateFreedomOf";
import { nameCoordinate } from "./nameCoordinate";
import { partComfort } from "./partComfort";

/**
 * The coordinates of a body whose comfort counts, or what is missing for them.
 *
 * Named ones have to state it. Without names all that state it count, and one of them has
 * to.
 */
export function findComforts(
  { id, rig }: IAutoMovieResolvedBody,
  by: readonly IAutoMovieResolvedCoordinateUse[] | null,
): readonly IComfortUse[] | string {
  const named: readonly number[] | null = by &&
    [...new Set(by.flatMap((
    { coordinates },
  ) => [...coordinates]))];
  const found: IComfortUse[] = [];
  for (const coordinate of named ?? rig.coordinates.keys()) {
    const freedom: IAutoMovieRigFreedom | null = coordinateFreedomOf(
      rig,
      coordinate,
    );
    if (freedom?.comfort) {
      const unit: number = rig.coordinates[coordinate]!.unit === "deg"
        ? AutoMovieGeometryQuaternion.DEG2RAD
        : 1;
      found.push({
        coordinate,
        parts: partComfort(freedom.comfort, freedom.rest, unit),
      });
    } else if (named)
      return `comfort of ${nameCoordinate(rig, coordinate)} of ${id}`;
  }
  return found.length > 0 ? found : `comfort of ${id}`;
}

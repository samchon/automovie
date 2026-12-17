import type {
  IAutoMovieModelAnchor,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { quaternionFromBasis } from "../rotation/rotationOperations/quaternionFromBasis";

/**
 * The frame at a share of a straight bar's length: `+X` along the bar and `+Y`
 * along its own X, as a station on a sweep's spine has them.
 *
 * The place is that of `position_at` on an edge of build123d `fce780c8c0`
 * (`src/build123d/topology/one_d.py`, `Mixin1D`), whose normalized length runs
 * from 0 to 1.
 *
 * @param run The bar's length between its anchors, metres.
 * @throws {Error} If the station lies off the bar or asks for an angle.
 */
export function stationModelBar(
  run: number,
  station: IAutoMovieModelAnchor.IStation,
): IAutoMovieRigidTransform {
  const { at, angle } = station;
  if (!(at >= 0 && at <= 1))
    throw new Error(`a station of ${at} lies off the bar, 0 to 1`);
  if (angle !== undefined)
    throw new Error("a straight bar's station takes no angle");
  return {
    position: { x: 0, y: (at - 0.5) * run, z: 0 },
    rotation: quaternionFromBasis(
      { x: 0, y: 1, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: -1 },
    ),
  };
}

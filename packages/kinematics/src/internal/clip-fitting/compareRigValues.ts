import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import { findRigCoordinates } from "./findRigCoordinates";
import { followClipLeaders } from "./followClipLeaders";
import { orderClipLeaders } from "./orderClipLeaders";

/**
 * The value of each coordinate of the rig in the compared pose: that of the map, else that
 * at rest.
 *
 * @param stated Plain numbers of single coordinates.
 */
export function compareRigValues(
  rig: IAutoMovieResolvedRig,
  stated: readonly IAutoMovieStagingValue[],
  leaders = orderClipLeaders(rig),
): Float64Array {
  const values: Float64Array = Float64Array.from(
    rig.coordinates,
    ({ rest }) => rest,
  );
  const resolve = stated.length ? findRigCoordinates(rig) : undefined;
  for (const { of, axis, value } of stated) {
    const { coordinates } = resolve!(
      axis === undefined ? { of } : { of, axis },
    )!;
    values[coordinates[0]!] = value as number;
  }
  followClipLeaders(rig, leaders, values);
  return values;
}

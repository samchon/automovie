import type { IAutoMovieResolvedRig, IAutoMovieStagingValue } from "@automovie/interface";

import { findRigCoordinates } from "./findRigCoordinates";
import { followClipLeaders } from "./followClipLeaders";

/** The value of each coordinate of the rig in the compared pose: that of the map, else that at rest. */
export function compareRigValues(rig: IAutoMovieResolvedRig, stated: readonly IAutoMovieStagingValue[]): Float64Array {
  const values: Float64Array = Float64Array.from(rig.coordinates, ({ rest }) => rest);
  for (const { of, axis, value } of stated) {
    const { coordinates, shares } = findRigCoordinates(rig, { of, axis })!;
    coordinates.forEach((coordinate, index) => { values[coordinate] = shares![index]! * (value as number); });
  }
  followClipLeaders(rig, values);
  return values;
}

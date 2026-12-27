import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieRigCoordinate,
} from "@automovie/interface";

import { groupRigNumbers } from "../rig-reading/groupRigNumbers";

/**
 * Prepare the reader that gives the number of a named coordinate, or -1 when the rig has none of
 * that name.
 *
 * A joint with one coordinate needs no axis. One with several is not found without it. Each name
 * takes the same time, however many coordinates the rig has.
 *
 * @param numbers The numbers by joint and channel, where the rig has them already.
 */
export function prepareRigNumbers(
  coordinates: readonly IAutoMovieResolvedCoordinate[],
  numbers: ReadonlyMap<string, readonly number[]> = groupRigNumbers(
    coordinates,
  ),
): (name: IAutoMovieRigCoordinate) => number {
  return ({ of, axis }): number => {
    const own: readonly number[] = numbers.get(of) ?? [];
    if (axis !== undefined)
      return own.find((one) => coordinates[one]!.axis === axis) ??
      -1;
    const [first = -1, next]: readonly number[] = own;
    return next === first + 1 ? -1 : first;
  };
}

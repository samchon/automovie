import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieRigCoordinate,
} from "@automovie/interface";

import { prepareRigNumbers } from "./prepareRigNumbers";

/**
 * Number of a named coordinate, or -1 when the rig has none of that name.
 *
 * A joint with one coordinate needs no axis. One with several is not found without it. It looks
 * through the whole rig, so whoever asks for more than one name takes `prepareRigNumbers`.
 */
export function findRigNumber(
  coordinates: readonly IAutoMovieResolvedCoordinate[],
  name: IAutoMovieRigCoordinate,
): number {
  return prepareRigNumbers(coordinates)(name);
}

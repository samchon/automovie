import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";

import type { IMadeRig } from "./IMadeRig";

/**
 * Admit a rig that has no place in a file.
 *
 * The admission needs one by its type and reads none, so an empty one is given.
 */
export function admitMade(
  rig: IMadeRig,
): IAutoMovieStagingResult<IAutoMovieResolvedRig, IAutoMovieResolvedRig | null> {
  return AutoMovieKinematicsRigAdmission.admit({
    rig: { ...rig, location: { file: "", line: 1, column: 1 } },
  });
}

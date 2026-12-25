import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";

import type { IMadeRig } from "./IMadeRig";

/**
 * Admit a rig that has no place in a file, which changes nothing in what is admitted.
 */
export function admitMade(
  rig: IMadeRig,
): IAutoMovieStagingResult<IAutoMovieResolvedRig, IAutoMovieResolvedRig | null> {
  return AutoMovieKinematicsRigAdmission.admit({ rig });
}

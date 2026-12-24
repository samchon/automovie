import type {
  IAutoMovieResolvedDecision,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import { acceptStaged } from "./acceptStaged";

/** Admit every rig of a staging that states its rigs in place, and read it with what was decided. */
export function readStaged(staging: IAutoMovieStaging, decided: readonly IAutoMovieResolvedDecision[] = []): IAutoMovieStagingResult<IAutoMovieResolvedStaging, IAutoMovieResolvedStaging | null> {
  const rigs: Record<string, IAutoMovieResolvedRig> = {};
  for (const body of staging.bodies) {
    if (body.rig.type !== "rig") throw new Error(`${body.id} does not state its rig in place.`);
    rigs[body.id] = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: body.rig as IAutoMovieRig }));
  }
  return AutoMovieKinematicsStagingReading.read({ staging, rigs, decided });
}

import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { relationShares } from "../solve-order/relationShares";
import { holdBodies } from "./holdBodies";

/** Tell for each body and each phase in which it exists in whose frame its root is curved, in one list. */
export function readHolders(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
): readonly AutoMovieKinematicsHolderReading.IHeld[] {
  return holdBodies(
    staging,
    schedule,
    schedule.phases.map((_, phase) => relationShares(staging, schedule, phase)),
  ).flat();
}

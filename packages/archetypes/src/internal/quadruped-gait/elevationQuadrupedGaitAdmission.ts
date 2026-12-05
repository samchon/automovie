import type { IAutoMovieGaitTable } from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";

import { refuseQuadrupedGaitAdmission } from "./refuseQuadrupedGaitAdmission";

/*
 * Admission of a gait table's optional extensions: landmark swing heights and
 * collected gaits. Kept apart from
 * `AutoMovieArchetypeQuadrupedLocomotion.admit` for that file's size.
 */
/**
 * Admit a gait's landmark elevation, each coordinate from zero to one.
 * Parameter elevation: The gait's elevation, if any.
 * Parameter axis: The gait's refusal axis.
 * Returns: The copied elevation field to spread into the gait, empty when
 * absent.
 * For a missing record or a coordinate
 * outside zero to one.
 */
export function elevationQuadrupedGaitAdmission(
  elevationQuadrupedGaitAdmission: IAutoMovieGaitTable.IPair | undefined,
  axis: string,
): Pick<AutoMovieArchetypeQuadrupedGait.IGait, "elevation"> {
  if (elevationQuadrupedGaitAdmission === undefined) return {};
  for (const end of ["fore", "hind"] as const)
    if (elevationQuadrupedGaitAdmission === null || elevationQuadrupedGaitAdmission[end] < 0 || elevationQuadrupedGaitAdmission[end] > 1)
      refuseQuadrupedGaitAdmission(
        `${axis}.elevation.${end}`,
        elevationQuadrupedGaitAdmission,
        "supply a fraction from zero through one",
      );
  return { elevation: { fore: elevationQuadrupedGaitAdmission.fore, hind: elevationQuadrupedGaitAdmission.hind } };
}

import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { refuseQuadrupedLocomotion } from "./refuseQuadrupedLocomotion";

/**
 * Admit a gait's landmark elevation, each coordinate from zero to one.
 * @param elevation The gait's elevation, if any.
 * @param axis The gait's refusal axis.
 * @returns The copied elevation field to spread into the gait, empty when
 * absent.
 * @throws {AutoMovieArchetypeRefusal} For a coordinate outside zero to one.
 */
export function elevationQuadrupedGaitAdmission(
  elevation: IAutoMovieGaitTable.IPair | undefined,
  axis: string,
): Pick<AutoMovieArchetypeQuadrupedGait.IGait, "elevation"> {
  if (elevation === undefined) return {};
  for (const end of ["fore", "hind"] as const)
    if (elevation[end] < 0 || elevation[end] > 1)
      refuseQuadrupedLocomotion(
        `${axis}.elevation.${end}`,
        elevation,
        "supply a fraction from zero through one",
      );
  return { elevation: { fore: elevation.fore, hind: elevation.hind } };
}

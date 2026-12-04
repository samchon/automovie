import type { IAutoMovieGaitTable } from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedGait } from "../../../animals/AutoMovieArchetypeQuadrupedGait";

import { refuse } from "./refuse";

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
export function elevation(
  elevation: IAutoMovieGaitTable.IPair | undefined,
  axis: string,
): Pick<AutoMovieArchetypeQuadrupedGait.IGait, "elevation"> {
  if (elevation === undefined) return {};
  for (const end of ["fore", "hind"] as const)
    if (elevation === null || elevation[end] < 0 || elevation[end] > 1)
      refuse(
        `${axis}.elevation.${end}`,
        elevation,
        "supply a fraction from zero through one",
      );
  return { elevation: { fore: elevation.fore, hind: elevation.hind } };
}

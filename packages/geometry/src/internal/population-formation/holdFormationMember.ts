import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";

/** Read a member that no arrangement moves. */
export function holdFormationMember(
  position: IAutoMovieVector3,
): AutoMovieGeometryPopulationFormation.IFormationMemberReader {
  const standing: AutoMovieGeometryPopulationFormation.IFormationMemberStand = {
    position,
    turn: null,
  };
  return Object.assign(() => position, { stand: () => standing });
}

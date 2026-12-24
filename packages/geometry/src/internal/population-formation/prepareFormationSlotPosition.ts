import type {
  IAutoMoviePopulationPlacement,
  IAutoMovieFormationReform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFormationPlacement } from "./prepareFormationPlacement";
import { prepareGroundedFormationPoint } from "./prepareGroundedFormationPoint";

export function prepareFormationSlotPosition(
  formation: IAutoMoviePopulationPlacement,
): (
  slot: number,
  reform?: IAutoMovieFormationReform | null,
) => IAutoMovieVector3 {
  return prepareFormationPlacement(
    formation,
    prepareGroundedFormationPoint(formation),
  );
}

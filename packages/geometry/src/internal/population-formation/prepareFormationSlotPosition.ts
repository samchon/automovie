import type {
  IAutoMovieFormationReform,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createPreparedLayouts } from "./createPreparedLayouts";
import { prepareFormationPlacement } from "./prepareFormationPlacement";
import { prepareGroundedFormationPoint } from "./prepareGroundedFormationPoint";

export function prepareFormationSlotPosition(
  formation: IAutoMoviePopulationPlacement,
): (
  slot: number,
  reform?: IAutoMovieFormationReform | null,
) => IAutoMovieVector3 {
  const prepared = createPreparedLayouts(formation);
  return prepareFormationPlacement(
    formation,
    prepareGroundedFormationPoint(formation, prepared.frame),
    prepared,
  );
}

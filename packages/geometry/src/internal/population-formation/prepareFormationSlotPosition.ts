import type {
  IAutoMovieFormationPlacement,
  IAutoMovieFormationReform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFormationPlacement } from "./prepareFormationPlacement";
import { prepareGroundedFormationPoint } from "./prepareGroundedFormationPoint";

export function prepareFormationSlotPosition(
  formation: IAutoMovieFormationPlacement,
): (
  slot: number,
  reform?: IAutoMovieFormationReform | null,
) => IAutoMovieVector3 {
  return prepareFormationPlacement(
    formation,
    prepareGroundedFormationPoint(formation),
  );
}

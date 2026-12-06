import type {
  IAutoMovieFormationPlacement,
  IAutoMovieFormationReform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assertFormationSlot } from "./assertFormationSlot";
import { formationGroundRelief } from "./formationGroundRelief";
import { prepareFormationPlacement } from "./prepareFormationPlacement";
import { prepareWorldFormationPoint } from "./prepareWorldFormationPoint";

export function formationSlotPosition(
  formation: IAutoMovieFormationPlacement,
  slot: number,
  reform: IAutoMovieFormationReform | null = null,
): IAutoMovieVector3 {
  assertFormationSlot(formation, slot);
  const world = prepareWorldFormationPoint(formation, (point) =>
    formationGroundRelief(formation, point),
  );
  return prepareFormationPlacement(formation, world)(slot, reform);
}

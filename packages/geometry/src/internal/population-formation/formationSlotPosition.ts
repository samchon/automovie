import type {
  IAutoMovieFormationReform,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assertFormationSlot } from "./assertFormationSlot";
import { createPreparedLayouts } from "./createPreparedLayouts";
import { prepareFormationPositions } from "./prepareFormationPositions";
import { prepareGroundedFormationPoint } from "./prepareGroundedFormationPoint";

/**
 * One slot's world position, the ground under the member lifting it by its
 * height over the ground at the anchor.
 *
 * The ground reader is prepared once for the query, as
 * {@link prepareFormationSlotPosition} prepares it once for every slot.
 */
export function formationSlotPosition(
  formation: IAutoMoviePopulationPlacement,
  slot: number,
  reform: IAutoMovieFormationReform | null = null,
): IAutoMovieVector3 {
  assertFormationSlot(formation, slot);
  const prepared = createPreparedLayouts(formation);
  return prepareFormationPositions(
    formation,
    (point) => prepareGroundedFormationPoint(formation, prepared.frame)(point),
    prepared,
  ).place(slot, reform);
}

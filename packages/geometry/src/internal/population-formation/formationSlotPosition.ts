import type {
  IAutoMoviePopulationPlacement,
  IAutoMovieFormationReform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assertFormationSlot } from "./assertFormationSlot";
import { prepareFormationSlotPosition } from "./prepareFormationSlotPosition";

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
  return prepareFormationSlotPosition(formation)(slot, reform);
}

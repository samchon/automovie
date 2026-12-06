import { prepareHumanLegPlacement } from "../leg-placement/prepareHumanLegPlacement";
import type { IPlanHangBracedPlaced as IPlaced } from "./IPlanHangBracedPlaced";

/**
 * A foot's placement over the stances and its leg's goal.
 */
export interface IPlanHangBracedFoot {
  at: (t: number) => IPlaced;
  goal: ReturnType<typeof prepareHumanLegPlacement>;
}

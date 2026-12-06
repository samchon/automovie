import type { IFurnishingRectPlacement } from "./IFurnishingRectPlacement";

/**
 * One member of the repeated group, placed at the group's own origin.
 */
export interface IFurnishRoomGroupPart {
  /**
   * Local role suffix; empty selects the group role.
   */
  role: string;

  /**
   * The member's placement relative to the group origin.
   */
  placement: IFurnishingRectPlacement;
}

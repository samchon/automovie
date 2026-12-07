import type { IBuildingPlansRegion } from "./IBuildingPlansRegion";

/**
 * A named room in one normalized level.
 */
export interface IBuildingPlansRoom {
  /**
   * Path segment unique to this level.
   */
  readonly id: string;

  /**
   * Room's local floor plan.
   */
  readonly region: IBuildingPlansRegion;

  /**
   * Walkable portion of the floor beyond the physical wall thickness.
   */
  support: Pick<IBuildingPlansRegion, "rings" | "anchor">;

  /**
   * Floor region after adding any generated stair voids.
   */
  floor?: IBuildingPlansRegion;

  /**
   * Ceiling region after adding any generated stair voids.
   */
  ceiling?: IBuildingPlansRegion;
}

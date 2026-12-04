import type { IRegion } from "./IRegion";

/**
 * A named room in one normalized level.
 */
export interface IRoom {
  /*
   * Path segment unique to this level.
   */
  readonly id: string;

  /*
   * Room's local floor plan.
   */
  readonly region: IRegion;

  /*
   * Walkable portion of the floor beyond the physical wall thickness.
   */
  support: Pick<IRegion, "rings" | "anchor">;

  /*
   * Floor region after adding any generated stair voids.
   */
  floor?: IRegion;

  /*
   * Ceiling region after adding any generated stair voids.
   */
  ceiling?: IRegion;
}

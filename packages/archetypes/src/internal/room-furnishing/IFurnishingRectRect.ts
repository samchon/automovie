/*
 * Plan rectangles and placed rest boxes in a furnished room's frame.
 *
 * The room planner and its relation resolver share these: a placement turns a
 * model's measured rest box about +Y, projects it onto XZ and translates it,
 * and every fit test compares those plan rectangles. Rectangles are full
 * height, so two pieces whose plans overlap conflict at any elevation.
 */
/**
 * XZ occupancy in the room frame, in metres.
 */
export interface IFurnishingRectRect {
  /**
   * Lower X edge.
   */
  minX: number;

  /**
   * Upper X edge.
   */
  maxX: number;

  /**
   * Lower Z edge.
   */
  minZ: number;

  /**
   * Upper Z edge.
   */
  maxZ: number;
}

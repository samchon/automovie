import type { IAutoMovieFurnishingOverride } from "./IAutoMovieFurnishingOverride";
import type { IAutoMovieFurnishingRectangle } from "./IAutoMovieFurnishingRectangle";
import type { IAutoMovieFurnishingRoomSize } from "./IAutoMovieFurnishingRoomSize";

/**
 * A rectangular room in which a furnishing kit places its props.
 *
 * The kit's placement frame is at the floor centre, with Y up. All plan
 * dimensions are metres. Use the room dimensions inside its walls. The compiler
 * of the kit's content checks that the room and the aisle are positive and that
 * the areas and every piece fit the room, and a finding names what meets what and
 * how deep.
 */
export interface IAutoMovieFurnishingLayout {
  /** Interior width along X and depth along Z. */
  readonly room: IAutoMovieFurnishingRoomSize;

  /** Width between generated groups and at the room's sides, default 0.915 m. */
  readonly aisle?: number;

  /**
   * Named areas such as a door swing. The XZ coordinates are the rectangle's
   * lower corner in the room frame.
   */
  readonly keepClear?: Readonly<Record<string, IAutoMovieFurnishingRectangle>>;

  /**
   * Placements by role, such as `bed` or `table-1/chair-near`, measured from the
   * room centre, with default yaw zero. A role that the kit does not furnish is
   * refused with those it does.
   */
  readonly overrides?: Readonly<Record<string, IAutoMovieFurnishingOverride>>;
}

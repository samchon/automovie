import type { IAutoMovieFurnishingOverride } from "./IAutoMovieFurnishingOverride";
import type { IAutoMovieFurnishingRectangle } from "./IAutoMovieFurnishingRectangle";
import type { IAutoMovieFurnishingRoomSize } from "./IAutoMovieFurnishingRoomSize";

/**
 * A rectangular room in which a furnishing kit places its props.
 *
 * The kit's placement frame is at the floor centre, with Y up. All plan
 * dimensions are metres. The environment compiler refuses a room without
 * positive size, an aisle where a free space or a row uses it, and reserved
 * rectangles and overridden props that leave the useful room. Use the room
 * dimensions inside its walls.
 *
 * A layout that cannot be furnished but has a value that works is refused with a
 * finding that names the failing field: an override that leaves the room gives
 * the origin range that keeps it inside, an override that overlaps another piece
 * or a `keepClear` area gives the nearest clear origin at the same heading, an
 * override of a role the kit does not furnish lists the furnished roles, and a
 * bad `keepClear` area gives the useful room's bounds.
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

  /** Role-keyed placements measured from the room centre, with default yaw zero. */
  readonly overrides?: Readonly<Record<string, IAutoMovieFurnishingOverride>>;
}

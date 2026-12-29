import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentLevel } from "./IAutoMovieEnvironmentLevel";
import type { IAutoMovieEnvironmentRoof } from "./IAutoMovieEnvironmentRoof";
import type { IAutoMovieEnvironmentStair } from "./IAutoMovieEnvironmentStair";

/**
 * A building of storeys. It stands as its place stands: a deckhouse leans with its
 * ship, and its rooms, floors and stairs with it.
 *
 * The author states rooms. The compiler finds the walls they share, joins and
 * cuts them, and lays the slabs. It publishes these anchors, each with `+Y` the building's own:
 *
 * - `<level>/<room>`: the middle of the rectangle about the room's outline, on the
 *   floor, with the building's axes.
 * - `<level>/<opening>`: the middle of the opening's foot, on the wall's centre
 *   line, with `+Z` from `from` toward `to`.
 * - `<level>/<opening>/clear/left`, `/right` and `/head`: the clear passage's
 *   edges, `left` toward `-X`.
 * - `<level>/<opening>/<id>`: each joint and site, at rest, of the model that
 *   fills the opening.
 * - `stairs/<stair>/from` and `/to`: the ends of a flight on its two floors, with
 *   the building's axes.
 */
export interface IAutoMovieEnvironmentBuilding {
  /** Discriminator. */
  type: "building";

  /**
   * Storeys from the lowest up.
   *
   * @minItems 1
   */
  levels: readonly IAutoMovieEnvironmentLevel[];

  /**
   * Thickness of every wall that states none, metres, half on each side of the
   * rooms' outlines.
   *
   * @exclusiveMinimum 0
   */
  wallThickness: number;

  /**
   * Thickness of every floor slab and of every ceiling slab, metres. Each storey
   * has both, unless it is open above, so equal storeys are equal whatever lies above
   * or below them. Address one slab in a host opening by its entry, level,
   * room and `floor` or `ceiling`. Adjacent slabs are separate hosts.
   *
   * @exclusiveMinimum 0
   */
  slabThickness: number;

  /** Walls and slabs. */
  finish: IAutoMovieEnvironmentFinish;

  /** The floor slabs, where they differ. */
  floor?: IAutoMovieEnvironmentFinish;

  /**
   * Flights between named landings. An unrelated storey between the landing
   * elevations requires no stop. A flight cuts only the slabs it crosses. A storey of a
   * building that has some is not called `stairs`.
   */
  stairs?: readonly IAutoMovieEnvironmentStair[];

  /**
   * Roofs over the ceiling slabs, which stay, or over an open storey. A storey of a building that has some
   * is not called `roofs`.
   */
  roofs?: readonly IAutoMovieEnvironmentRoof[];
}

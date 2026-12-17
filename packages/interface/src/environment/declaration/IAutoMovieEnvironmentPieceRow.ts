import type { IAutoMovieEnvironmentPiece } from "./IAutoMovieEnvironmentPiece";
import type { IAutoMovieEnvironmentPieceMove } from "./IAutoMovieEnvironmentPieceMove";

/**
 * A group that stands many times in rows, such as a table with its chairs.
 *
 * Slots of the group's box step from the `-x`, `-z` corner of the rectangle about
 * the room, along `+X` first, one aisle from the walls and from each other. A slot
 * that meets a piece or a free space is passed over. A count beyond the free
 * slots is refused with the number that fits. The group numbered from 1 gives its
 * pieces the names `<id>-<number>/<piece>`.
 */
export interface IAutoMovieEnvironmentPieceRow {
  /** Id, unique among the pieces and rows of the room. */
  id: string;

  /**
   * How many groups stand.
   *
   * @type uint32
   * @minimum 1
   */
  count: number;

  /**
   * Free width between groups and along the walls, metres.
   *
   * @minimum 0
   */
  aisle: number;

  /**
   * The group's pieces, related to each other. Only `at`, `beside` and `on` place
   * them, and `at` reads the group's own frame.
   *
   * @minItems 1
   */
  pieces: readonly IAutoMovieEnvironmentPiece[];

  /**
   * Id of the group's piece that goes by the group's own name, `<id>-<number>`,
   * such as the table of a table with its chairs. Absent, every piece has its own
   * name after the group's.
   */
  lead?: string;

  /** Pieces of single groups that stand elsewhere in the room. */
  moves?: readonly IAutoMovieEnvironmentPieceMove[];
}

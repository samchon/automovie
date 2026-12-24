import type { IAutoMovieEnvironmentPiece } from "./IAutoMovieEnvironmentPiece";

/**
 * A group that stands many times in rows, such as a table with its chairs.
 *
 * Slots of the group's box step from the `-x` end of the starting wall of
 * the room, along `+X` first, one aisle from the walls and from each other. A slot
 * that meets a piece or a free space is passed over. A count beyond the free
 * slots stands as far as they reach, and a finding gives that number. The group numbered from 1 gives its
 * pieces the names `<id>-<number>/<piece>`.
 */
export interface IAutoMovieEnvironmentPieceRow {
  /** Id, unique among the pieces and rows of the room. */
  id: string;

  /** Start one aisle from this local wall and advance towards the opposite wall. Defaults to `-z`. */
  startWall?: "-z" | "+z";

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
   * @exclusiveMinimum 0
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
}

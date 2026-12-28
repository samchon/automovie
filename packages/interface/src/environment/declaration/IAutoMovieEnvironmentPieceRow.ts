import type { IAutoMovieEnvironmentPiece } from "./IAutoMovieEnvironmentPiece";
import type { IAutoMovieEnvironmentSpan } from "./IAutoMovieEnvironmentSpan";

/**
 * A group that stands many times in rows or along a wall, such as a table with its chairs
 * or keyed lockers/benches.
 *
 * When {@link keys} is supplied, each group and its pieces take the stable literal key
 * `<id>-<key>` / `<id>-<key>/<piece>` so removing one key leaves remaining groups intact.
 * Otherwise slots of the group's box step from the `-x` end of the starting wall of
 * the room, along `+X` first, one aisle from the walls and from each other, naming groups
 * `<id>-<number>` / `<id>-<number>/<piece>`.
 */
export interface IAutoMovieEnvironmentPieceRow {
  /** Id, unique among the pieces and rows of the room. */
  id: string;

  /** Start one aisle from this local wall and advance towards the opposite wall. Defaults to `-z`. */
  startWall?: "-z" | "+z";

  /**
   * Explicit ordered group keys. When present, groups take `<id>-<key>` and an empty
   * list places zero groups cleanly.
   */
  keys?: readonly string[];

  /**
   * How many groups stand when {@link keys} is absent.
   *
   * @type uint32
   * @minimum 1
   */
  count?: number;

  /**
   * Free width between groups and along the walls, metres. Defaults to 0 when
   * placed along a {@link wall}.
   *
   * @exclusiveMinimum 0
   */
  aisle?: number;

  /** Optional room wall id along which keyed or counted groups stand in sequence. */
  wall?: string;

  /** Optional span along {@link wall} bounding where the wall row runs. */
  along?: IAutoMovieEnvironmentSpan;

  /** Optional clearance gap in metres between consecutive groups placed along {@link wall}. */
  gap?: number;

  /**
   * The group's pieces, related to each other. Only `at`, `beside` and `on` place
   * them, and `at` reads the group's own frame.
   *
   * @minItems 1
   */
  pieces: readonly IAutoMovieEnvironmentPiece[];

  /**
   * Id of the group's piece that goes by the group's own name, `<id>-<key>` or `<id>-<number>`,
   * such as the table of a table with its chairs. Absent, every piece has its own
   * name after the group's.
   */
  lead?: string;
}

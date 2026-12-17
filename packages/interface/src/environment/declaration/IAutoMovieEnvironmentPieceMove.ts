import type { IAutoMovieEnvironmentRelationAt } from "./IAutoMovieEnvironmentRelationAt";

/**
 * One piece of one group of a row, standing elsewhere than its group puts it. It
 * takes its place before the groups are laid, so they pass over it. Whatever lies
 * `on` it goes with it, and the rest of the group stays.
 */
export interface IAutoMovieEnvironmentPieceMove {
  /**
   * The group's number, from 1.
   *
   * @type uint32
   * @minimum 1
   */
  number: number;

  /** Id of the group's piece. */
  piece: string;

  /** Where it stands, in the room's frame. */
  relation: IAutoMovieEnvironmentRelationAt;
}

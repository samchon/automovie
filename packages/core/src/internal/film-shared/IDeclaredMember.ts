import { IAutoMovieCastMember } from "@automovie/interface";

/**
 * A cast member with the index it was first declared at.
 */
export interface IDeclaredMember {
  /**
   * The script's first declaration of the node.
   */
  member: IAutoMovieCastMember;

  /**
   * Its index in `script.cast`, for duplicate reports.
   */
  index: number;
}

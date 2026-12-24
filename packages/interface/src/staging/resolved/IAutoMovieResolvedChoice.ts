import type { IAutoMovieStagingChoice } from "../choice/IAutoMovieStagingChoice";
import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";
import type { IAutoMovieResolvedStatement } from "./IAutoMovieResolvedStatement";

/** A choice whose groups were read, each as if it had been taken. */
export interface IAutoMovieResolvedChoice {
  /** The occurrence. */
  readonly address: IAutoMovieStagingAddress;

  /** The choice as it was declared. */
  readonly choice: IAutoMovieStagingChoice;

  /**
   * Number of its own moment of choice, which is bound 0 to 0 to the one that the author
   * names. It is the `begin` of the address and stays when the choice was decided. While
   * the choice is open it is an event that does not come, so what waits for it does not
   * either, and everything else keeps its second.
   */
  readonly moment: number;

  /** Number of the last moment of the group that will be taken. */
  readonly end: number;

  /**
   * When each group can be taken, in the order of the groups: a condition at the
   * moment that the author names, whose second is known while the choice is open, with
   * its names already found, or `null` for always.
   */
  readonly when: readonly (IAutoMovieResolvedStatement | null)[];

  /**
   * The statements of each group, in the order of the groups. The numbers of the
   * statements and moments that a group adds go on behind the lists of the staging, and
   * they do so for each group alike. So one number means something else in each group.
   */
  readonly groups: readonly (readonly IAutoMovieResolvedStatement[])[];
}

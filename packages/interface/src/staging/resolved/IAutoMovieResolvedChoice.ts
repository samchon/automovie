import type { IAutoMovieStagingChoice } from "../choice/IAutoMovieStagingChoice";
import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";
import type { IAutoMovieResolvedStatement } from "./IAutoMovieResolvedStatement";

/** A choice whose groups were read, each as if it had been taken. */
export interface IAutoMovieResolvedChoice {
  /** The occurrence. */
  readonly address: IAutoMovieStagingAddress;

  /** The choice as it was declared. */
  readonly choice: IAutoMovieStagingChoice;

  /** Number of the moment of choice. */
  readonly moment: number;

  /** Number of the last moment of the group that will be taken. */
  readonly end: number;

  /**
   * When each group can be taken, in the order of the groups: a condition at the
   * moment of choice, with its names already found, or `null` for always.
   */
  readonly when: readonly (IAutoMovieResolvedStatement | null)[];

  /** The statements of each group, in the order of the groups. */
  readonly groups: readonly (readonly IAutoMovieResolvedStatement[])[];
}

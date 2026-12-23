import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";

/** The second of a declared instant. */
export interface IAutoMovieStagedInstant {
  /** The statement with its pass. */
  readonly statement: IAutoMovieStagingAddress;

  /** Its second, or `null` for an event that never came. */
  readonly second: number | null;
}

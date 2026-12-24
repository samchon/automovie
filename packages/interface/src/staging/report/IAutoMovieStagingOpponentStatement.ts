import type { IAutoMovieStagingAddress } from "./IAutoMovieStagingAddress";

/** Another statement. */
export interface IAutoMovieStagingOpponentStatement {
  /** The variant. */
  readonly type: "statement";

  /** The statement with its pass. */
  readonly statement: IAutoMovieStagingAddress;
}

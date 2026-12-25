import type { IAutoMovieModelTransmission } from "@automovie/interface";

/** The rows that two joints can follow. */
export interface IFittedRows {
  readonly rows: IAutoMovieModelTransmission.IPoint[];

  /** The leader where the rows end elsewhere than its range, and the follower where they go past its stops. */
  readonly faults: readonly ("leader" | "follower")[];
}

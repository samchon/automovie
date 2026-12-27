import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IPairGround } from "./IPairGround";

/** What every movement of one staging at its seconds has in common for its distances. */
export interface IMovementGround {
  /** The staging. */
  readonly staging: IAutoMovieResolvedStaging;

  /** Its seconds. */
  readonly schedule: IAutoMovieResolvedSchedule;

  /** See a movement as what every measure of a motion reads. */
  readonly open: (
    pieces: readonly IAutoMovieResolvedPieces[],
  ) => IMeasureContext;

  /** What its pairs have in common. */
  readonly pairs: IPairGround;
}

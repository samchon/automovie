import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { IJoinedCoordinates } from "./IJoinedCoordinates";
import type { IPreparedRelations } from "./IPreparedRelations";
import type { ReportFinding } from "./ReportFinding";

/** What every motion of one staging at its seconds has in common, whatever its bodies do. */
export interface IWritingBase {
  /** The times in which each body exists. */
  readonly spans: readonly (readonly IAutoMovieMotionInterval[])[];

  /** The relations that come before the motion ends. */
  readonly relations: IPreparedRelations;

  /** Let the entries of one body follow each other over the time in which it exists. */
  readonly cover: (
    body: number,
    entries: readonly IAutoMovieResolvedPieces[],
    report: ReportFinding,
  ) => readonly IAutoMovieResolvedPieces[];

  /** Join what each coordinate of one body does over the entries that `cover` has given. */
  readonly join: (
    body: number,
    entries: readonly IAutoMovieResolvedPieces[],
    report: ReportFinding,
  ) => IJoinedCoordinates;
}

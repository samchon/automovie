import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";

/** What is known of the bodies in one phase. */
export interface IMovementSource {
  /** The staging that was read. */
  readonly staging: IAutoMovieResolvedStaging;

  /** Its seconds and its phases. */
  readonly schedule: IAutoMovieResolvedSchedule;

  /** The movements that are known. */
  readonly pieces: readonly IAutoMovieResolvedPieces[];

  /** Number of the phase. */
  readonly phase: number;

  /** The relations that carry a body in the phase, for a reader that asks at many of its seconds. */
  readonly carriers?: () => readonly AutoMovieKinematicsFrameReading.IRelation[];

  /** Where each contact of the staging came to rest, for the same reader. */
  readonly resting?: () => readonly AutoMovieKinematicsContactPlacing.IPlace[];
}

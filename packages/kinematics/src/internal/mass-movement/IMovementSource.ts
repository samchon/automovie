import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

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
}

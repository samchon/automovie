import type {
  IAutoMovieResolvedMass,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/** What is written of a piece. */
export interface IWrittenPiece {
  readonly records: readonly IAutoMovieResolvedMass[];

  /** Place and speed along x and place and speed along z at its end. */
  readonly state: readonly number[];

  /** Angular momentum at its end in level axes, or `null` where nothing decides it. */
  readonly turning: Vector | null;
}

import type {
  IAutoMovieResolvedFrame,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** A frame that an addition moves, with the way and the turn that it adds. */
export interface IAddedFrame {
  /** Number of the addition. */
  readonly addition: number;

  /** Number of the target in its list. */
  readonly target: number;

  readonly frame: IAutoMovieResolvedFrame;

  /** The frame in whose axes the addition is stated. */
  readonly seen: IAutoMovieResolvedFrame;

  /** Metres. */
  readonly move: IAutoMovieStagedCurve;

  /** Rotation vector, degrees. */
  readonly turn: IAutoMovieStagedCurve;
}

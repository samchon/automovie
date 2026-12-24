import type { IAutoMovieVector3 } from "@automovie/interface";

/** A point from which something gives a force. */
export interface IWrenchBearer {
  /** From the point that moments are told about, metres. */
  readonly arm: IAutoMovieVector3;

  /** Directions of its force. */
  readonly pushes: readonly IAutoMovieVector3[];

  /** Whether it gives a moment too. */
  readonly turns: boolean;
}

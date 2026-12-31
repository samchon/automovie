import type { AutoMovieCompilerSide, IAutoMovieResolvedFrame } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";

/** Some frames on loose parts, followed through one movement. */
export interface ILooseFollowed {
  /** Seconds at which a stored state of their parts begins or ends. They stand in no order and may repeat. */
  readonly bends: readonly number[];

  /** Lists the knots of all curves behind the frames, for whoever asks for a bound. They stand in no order and may repeat. */
  readonly knots: () => readonly number[];

  /** Tells where the frames are at a second. One that has no place there has no entry. */
  readonly placeAt: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => readonly AutoMovieKinematicsFrameReading.ILoose[];

  /**
   * Bounds the place or the attitude of one of the frames in the world over a part without a bend and a
   * knot, as `IFitProof.rates` does. The frame is known by itself, and another one has no bound.
   */
  readonly bound: (
    frame: IAutoMovieResolvedFrame,
    kind: "place" | "attitude",
    start: number,
    end: number,
  ) => Float64Array | null;
}

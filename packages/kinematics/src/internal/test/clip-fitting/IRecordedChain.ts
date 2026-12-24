import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

/** A chain that moves by formulas. */
export interface IRecordedChain {
  /** Metres of each link. It hangs straight down from `root` in the common pose. */
  readonly lengths: readonly number[];

  /** Turn of a link against the one above it. */
  readonly turn: (link: number, second: number) => IAutoMovieQuaternion;

  /** Place of the root. Its height in the common pose is the sum of the lengths. */
  readonly place: (second: number) => IAutoMovieVector3;

  /** Seconds that are recorded. */
  readonly seconds: number;

  /** Keys of a second. */
  readonly rate: number;

  /**
   * How the keys are joined. `cubicspline` states the rates of the formulas, so a place
   * that is a cubic between two keys is recorded without error.
   */
  readonly interpolation: "linear" | "cubicspline";
}

import type { IAutoMovieVector3 } from "@automovie/interface";

/** Inputs for solving a fixed-speed arrow launch velocity onto a world target. */
export interface IArcheryFlightAimInput {
  /** Launch point (tip or origin) at release, world metres. */
  readonly origin: IAutoMovieVector3;

  /** Target world point, metres. */
  readonly target: IAutoMovieVector3;

  /**
   * Positive arrow launch speed relative to the archer, metres per second.
   *
   * @exclusiveMinimum 0
   */
  readonly speed: number;

  /** Flatter (`direct`, default) or lobbed (`high`) ballistic arc. */
  readonly arc?: "direct" | "high";

  /** Constant gravity vector, m/s²; `AutoMovieCoreGravity.down()` when absent. */
  readonly gravity?: IAutoMovieVector3;

  /**
   * Optional moving carrier velocity (horse or chariot) at release, world m/s.
   * When present, solves the archer's bow-relative launch of magnitude `speed`
   * whose sum with `carrierVelocity` lands on `target`.
   */
  readonly carrierVelocity?: IAutoMovieVector3;
}

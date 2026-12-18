import type { IAutoMovieMotionMovement } from "./IAutoMovieMotionMovement";

/**
 * A place in a team put to a pole, counted in the team's own spacings and ranks
 * beside the movement that leads it.
 *
 * The compiler places the member `spacings * spacing` metres to the left of the
 * leader's path and `ranks * length + ahead` metres ahead along it.
 */
export interface IAutoMovieMotionTrajectoryHitched {
  /** A place in a hitch. */
  readonly type: "hitched";

  /** The movement whose last body leads, such as the pole's head. */
  readonly leader: IAutoMovieMotionMovement;

  /** Spacings to the left of the pole; negative is to the right. */
  readonly spacings: number;

  /** Ranks ahead of the wheelers, zero for the wheelers. */
  readonly ranks: number;

  /** Metres between the centres of members abreast. */
  readonly spacing: number;

  /** Metres between ranks. */
  readonly length: number;

  /** Metres this member keeps its root before its rank's line. */
  readonly ahead: number;
}

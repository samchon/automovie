/** Kick a closed door open at its latch side. */
export interface IAutoMovieMotionHumanCoverBreach {
  /** Discriminant: a door breach. */
  kind: "breach";

  /** Subject of the hinged door prop. */
  door: string;
}

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";

/** A place that is wanted at a second of the phases, along directions in level axes. */
export interface IMassWant extends Pick<
  AutoMovieKinematicsMassMovement.IWish,
  "second" | "along" | "weight" | "transferLimits"
> {
  /** The smaller, the stronger. A base has the greatest. */
  readonly rank: number;
}

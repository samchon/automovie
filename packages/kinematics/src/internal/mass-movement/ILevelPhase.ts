import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelContact } from "./ILevelContact";

/** One phase of a group in level axes. */
export interface ILevelPhase {
  /** As it was asked. Its curves stay in world axes. */
  readonly source: AutoMovieKinematicsMassMovement.IPhase;

  /** What bears the mass, all on one level plane. */
  readonly contacts: readonly ILevelContact[];

  /** Masses that join or leave at its begin. */
  readonly joins: readonly AutoMovieKinematicsMassMovement.IJoin[];

  /** Sum of the pushes at its begin, newton seconds. */
  readonly impulse: AutoMovieKinematicsMassMovement.IPush["impulse"];

  /** The part of the mass that was there before, 1 where nothing joins. */
  readonly kept: number;
}

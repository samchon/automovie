import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";

/** A time of a group in which the same things act on it. */
export interface IMassStretch {
  /** The phase that it is a part of. A friction that nobody states never slips here. */
  readonly source: AutoMovieKinematicsMassMovement.IPhase;

  /** Seconds. */
  readonly begin: number;
  readonly end: number;

  /** What joins, leaves and pushes at its begin. */
  readonly joins: readonly AutoMovieKinematicsMassMovement.IJoin[];
  readonly pushes: readonly AutoMovieKinematicsMassMovement.IPush[];

  /** Numbers of the groups that hold this one over it. */
  readonly holders: readonly number[];

  /**
   * What decides its movement.
   *
   * - `borne`: contacts or holders bear it where its keys want it.
   * - `free`: nothing bears it.
   * - `slides`: each contact slides, so friction in motion decides the level movement.
   * - `rolls`: each contact is on an axle of known strength, so that decides the speed along it.
   * - `swings`: it hangs from its contacts and nothing wants a place of it.
   */
  readonly law: "borne" | "free" | "slides" | "rolls" | "swings";
}

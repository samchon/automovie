import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelContact } from "./ILevelContact";
import type { ILevelHold } from "./ILevelHold";

/** One phase of a group in level axes, or the part of it over which the same holds act. */
export interface ILevelPhase {
  /** As it was asked. Its curves stay in world axes. */
  readonly source: AutoMovieKinematicsMassMovement.IPhase;

  /** Its index among the phases that were asked. */
  readonly index: number;

  /** What bears the mass. */
  readonly contacts: readonly ILevelContact[];

  /** Holds to other groups that act all through it. */
  readonly holds: readonly ILevelHold[];

  /** Whether anything bears the mass. Without it the phase is a flight. */
  readonly bears: boolean;

  /**
   * Least and greatest upward force that all contacts can give, newtons. Without an end
   * where one of them can hold on or push down, or where a hold acts.
   */
  readonly lift: readonly [least: number, most: number];

  /**
   * Mass that resists beside that of the bodies and has no weight, kilograms, row by row
   * in level axes, or `null` for none.
   */
  readonly resists: readonly (readonly number[])[] | null;

  /** Masses that join or leave at its begin. */
  readonly joins: readonly AutoMovieKinematicsMassMovement.IJoin[];

  /** Change of the velocity by the pushes at its begin, metres per second. */
  readonly pushed: AutoMovieKinematicsMassMovement.IPush["impulse"];

  /** The part of the mass that was there before, 1 where nothing joins. */
  readonly kept: number;
}

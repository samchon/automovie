import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IFightDrive } from "./IFightDrive";

/** One named blow on any body: its limb, its trunk, its feet and its pace. */
export interface IFightBlow {
  /** The chamber, the bend and the way through the target, for the limb of this side. */
  readonly drive: (side: AutoMovieHumanSide) => IFightDrive;

  /** Metres per second at the contact. */
  readonly speed: number;

  /** Seconds to the chamber, to the contact, past it and back to the guard. */
  readonly seconds: readonly [preparation: number, delivery: number, follow: number, recovery: number];

  /** How much of the blow its preparation shows, 0 to 1. */
  readonly telegraph: number;

  /** Degrees the shoulders turn to bring the striking one ahead; none when absent. */
  readonly turn?: number;

  /**
   * Degrees the body turns on the ball of the standing foot, at the chamber and at the
   * contact, toward the back of the striking side; none when absent.
   */
  readonly spin?: readonly [chamber: number, contact: number];

  /** The feet may step in as far as the target asks. */
  readonly steps?: true;
}

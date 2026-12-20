import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IDistalEndSwivelReadings } from "./IDistalEndSwivelReadings";

export interface IDistalEndSwivelReader {
  /**
   * The abduction's interval, rest-relative degrees within a quarter turn
   * either way; null when unbounded.
   */
  abduction: readonly [number, number] | null;

  /**
   * The flexion's interval, rest-relative degrees, no wider than a half turn;
   * null when unbounded.
   */
  flexion: readonly [number, number] | null;

  /**
   * Whether the joint's rest carries the mid segment's axis onto its
   * right-handed twist axis (1) or onto the opposite of it (-1); the three
   * components are those of the direction times this sense, which is where
   * the twist axis itself is carried.
   */
  sense: 1 | -1;

  /**
   * The readings over a turn of the swivel.
   *
   * @param direction The mid segment's world long axis by swivel, degrees.
   * @returns The three components as sinusoids.
   */
  read: (
    direction: (swivel: number) => IAutoMovieVector3,
  ) => IDistalEndSwivelReadings;
}

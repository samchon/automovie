import type { AutoMovieHumanSide } from "@automovie/interface";

/** What a landing's legs are checked against. */
export interface IFlightLandLegs {
  /** The seconds the root's course turns at, the touchdown first. */
  readonly times: readonly number[];

  /** The feet that bear. */
  readonly sides: readonly AutoMovieHumanSide[];

  /** The height of their support, world metres. */
  readonly ground: number;
}

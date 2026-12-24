/** What bounds a feature over a span of film time. */
export interface IFeatureTravel {
  /** The rigid part that carries it. Features of one part keep their distances. */
  readonly part: string;

  /** Metres that the feature travels at most, at an even limit of speed. Infinity when none is known. */
  readonly way: number;

  /** Radians that its part turns at most. */
  readonly turn: number;
}

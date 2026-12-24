import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanFaceStations } from "./IHumanFaceStations";

/**
 * A named place of the face's skin, stated by the anthropometric stations of any person.
 *
 * It lies at the weighed mean of the stations, moved by `by`, as deep as the nearest skin.
 */
export interface IHumanFacePlace {
  /** The shares of the stations, which sum to one. */
  readonly of: Readonly<Partial<Record<Exclude<keyof IHumanFaceStations, "leftEye">, number>>>;

  /**
   * How far it lies from there forward, up and away from the median plane, in distances between
   * the centres of the eyes.
   */
  readonly by?: AutoMovieVector3Tuple;

  /** The lip that carries it, +1 the upper and -1 the lower one. */
  readonly lip?: 1 | -1;
}

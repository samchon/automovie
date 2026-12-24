import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HUMAN_FACE_PLACES } from "./HUMAN_FACE_PLACES";

/** How far the muscles of one expression move the places of the face. */
export interface IHumanFaceMotion {
  /**
   * Whether both sides of the face move together, under one channel of the motion's name, or each
   * by a channel of its own, whose name ends with `Left` or `Right`.
   */
  readonly sides: "together" | "each";

  /**
   * The shift of each place forward, up and away from the median plane, in distances between the
   * centres of the eyes. A place with a shift of zero holds the skin still. A place that is not
   * listed follows its neighbours.
   */
  readonly shifts: IHumanFaceMotion.IShifts;

  /** The shifts across the median plane, away from it on the side that the channel does not name. */
  readonly across?: IHumanFaceMotion.IShifts;
}
export namespace IHumanFaceMotion {
  /** A shift for each place that a motion states. */
  export type IShifts = Readonly<Partial<Record<keyof typeof HUMAN_FACE_PLACES, AutoMovieVector3Tuple>>>;
}

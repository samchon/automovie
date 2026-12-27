import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HUMAN_FACE_PLACES } from "./HUMAN_FACE_PLACES";

/** How far the muscles of one expression move the places of the face. */
export interface IHumanFaceMotion {
  /**
   * Whether both sides of the face move together, under one channel of the motion's name, or each
   * by a channel of its own, whose name ends with `Left` or `Right`. With `both` it has all three
   * channels, and the two of the sides add up to the one of the whole.
   */
  readonly sides: "together" | "each" | "both";

  /**
   * The shift of each place forward, up and away from the median plane, in distances between the
   * centres of the eyes. A place with a shift of zero holds the skin still. A place that is not
   * listed follows its neighbours.
   */
  readonly shifts: IHumanFaceMotion.IShifts;

  /** The shifts across the median plane, away from it on the side that the channel does not name. */
  readonly across?: IHumanFaceMotion.IShifts;

  /** The way of each lid over the globe, for a motion that carries the lids. */
  readonly lids?: IHumanFaceMotion.ILids;

  /**
   * The motion of the same eye before which the way of the lids gives way, for a muscle that rests while
   * its opponent acts. The more of that one, the less of this one, and none at its full strength.
   */
  readonly yields?: string;
}
export namespace IHumanFaceMotion {
  /** A shift for each place that a motion states. */
  export type IShifts = Readonly<Partial<Record<keyof typeof HUMAN_FACE_PLACES, AutoMovieVector3Tuple>>>;

  /**
   * One number for each lid. As the way of a motion it is a share of this person's own opening over
   * the pupil, toward the other lid where it is positive, so it holds for an eye of any size.
   */
  export interface ILids {
    readonly upper: number;
    readonly lower: number;
  }
}

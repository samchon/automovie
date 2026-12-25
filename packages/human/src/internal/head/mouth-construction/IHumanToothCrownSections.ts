import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/** A placed crown's frame and its sketches in millimetres. */
export interface IHumanToothCrownSections {
  /** The crown's axis from the neck toward the edge, unit. */
  axis: AutoMovieVector3Tuple;

  /** The sketches' mesiodistal axis, `axis x labial`, unit. */
  u: AutoMovieVector3Tuple;

  /** The sketches' labial axis, square to the crown's axis, unit. */
  v: AutoMovieVector3Tuple;

  /** The sketches from the neck to the last one before the tip. */
  rows: {
    /** Height above the neck. */
    above: number;

    /**
     * Places along `u` and `v` round the sketch (`readHumanCrownSketch`), the
     * labial middle at a quarter and the lingual middle at three quarters.
     */
    outline: AutoMovieVector2Tuple[];
  }[];

  /** Point that closes the crown on its axis, at the height that wear has left. */
  tip: AutoMovieVector3Tuple;

  /** A sketch's reading in the frame of the tooth's placement. */
  at(above: number, reading: AutoMovieVector2Tuple): AutoMovieVector3Tuple;
}

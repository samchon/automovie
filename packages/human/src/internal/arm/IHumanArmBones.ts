import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** The joints of the left arm in the calibration frame. */
export namespace IHumanArmBones {
  /** Joint centres, calibration mm. */
  export interface IBones {
    /** Glenohumeral centre. */
    shoulder: AutoMovieVector3Tuple;

    /** Elbow centre. */
    elbow: AutoMovieVector3Tuple;

    /** Wrist centre. */
    wrist: AutoMovieVector3Tuple;
  }
}

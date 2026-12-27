import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Calibration-millimetre foot dimensions and the map from normalized foot
 * coordinates into the left frame.
 */
export namespace IHumanFootFrame {
  /** A foot's dimensions in calibration millimetres. */
  export interface IDimensions {
    /** Back of the heel to the tip of the longest toe. */
    length: number;

    /** Greatest breadth across the metatarsal heads. */
    breadth: number;

    /** Height of the lateral malleolus. */
    ankle: number;

    /** Back of the heel to the head of the first metatarsal, along the foot's axis. */
    ball: number;
  }

  /** A foot's frame: its scales and the map from normalised coordinates. */
  export interface IFrame {
    /** Foot length, mm. */
    L: number;

    /** Foot breadth, mm. */
    B: number;

    /** Lateral malleolus height, mm. */
    H: number;

    /** First metatarsal head, `a`. */
    first: number;

    /** World point of normalised foot coordinates `[a, u, y mm]`, left frame. */
    at: (a: number, u: number, y: number) => AutoMovieVector3Tuple;
  }
}

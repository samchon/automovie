import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";

/**
 * Calibration-millimetre foot dimensions and the map from normalized foot
 * coordinates into the left frame.
 *
 * The interface package owns these declarations; AutoMovieHumanFootFrame in
 * Human supplies their runtime values.
 */
export namespace IAutoMovieHumanFootFrame {
  /** Plan registration shared by every reader of the foot. */
  export interface IRegistration {
    /** Ankle centre as fractions of heel-to-tip length and foot breadth. */
    ankleSite?: readonly [number, number];
  }

  /** A foot's dimensions in calibration millimetres. */
  export interface IDimensions extends IRegistration {
    /**
     * Outward rotation about the ankle in radians. Absent, the feet stand
     * parallel as in the Neutral-0 position.
     */
    yaw?: number;

    /** Back of the heel to the tip of the longest toe. */
    length: number;

    /** Greatest breadth across the metatarsal heads. */
    breadth: number;

    /** Height of the lateral malleolus. */
    ankle: number;
  }

  /** A foot's frame: its scales and the map from normalised coordinates. */
  export interface IFrame extends Required<IRegistration> {
    /** Foot length, mm. */
    L: number;

    /** Foot breadth, mm. */
    B: number;

    /** Lateral malleolus height, mm. */
    H: number;

    /** World point of normalised foot coordinates `[a, u, y mm]`, left frame. */
    at: (a: number, u: number, y: number) => AutoMovieVector3Tuple;

    /** The foot's lateral direction, left frame. */
    lateral: AutoMovieVector3Tuple;
  }
}

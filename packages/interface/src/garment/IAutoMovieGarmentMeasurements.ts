import type { IAutoMovieVector3 } from "../geometry";

/**
 * A person's own measures and the place they hang from, as a tailor takes them.
 *
 * Patterns for people are drafted from these. A cut for any other wearer reads the arcs of the
 * sections that the wearer declares.
 */
export interface IAutoMovieGarmentMeasurements {
  /** Centre of the waist in the wearer's frame, metres. */
  readonly waist: IAutoMovieVector3;

  readonly measures: IAutoMovieGarmentMeasurements.IMeasures;
}

export namespace IAutoMovieGarmentMeasurements {
  /**
   * Measures of the finished skin in metres, named and taken as FreeSewing
   * explains: https://freesewing.eu/docs/measurements. Girths are taut
   * horizontal tapes. A length from the high point of the shoulder is a taut tape down
   * the body, and any other distance from one level to another is vertical.
   */
  export interface IMeasures {
    /** Girth at the narrowest level between the seat and the armpits. */
    readonly waist: number;
    /** The part of `waist` across the back, from side to side. The sides lie on the upright plane through the waist's centre. */
    readonly waistBack: number;
    /** Top hip girth, midway between the waist and the seat (ISO 8559-1 5.3.12). */
    readonly hips: number;
    /** Girth where the buttocks stand out furthest. */
    readonly seat: number;
    /** The part of `seat` across the back, between the same sides. */
    readonly seatBack: number;
    /** Fullest girth of the thigh below the crotch, the mean of both legs. */
    readonly upperLeg: number;
    /** Girth where the chest stands out furthest. */
    readonly chest: number;
    /** Girth of the neck across its own axis, at its middle. */
    readonly neck: number;
    /** Over the back from one shoulder tip to the other. */
    readonly shoulderToShoulder: number;
    /** Degrees a shoulder falls from the neck as seen from the front, the mean of both sides. */
    readonly shoulderSlope: number;
    /**
     * Degrees a shoulder seam falls from square to the grain in flat cloth that lies over the front, the mean of both sides.
     * Three taut tapes state it: along the shoulder, and from both of its ends to one point below the neck at the armpit.
     */
    readonly shoulderSlopeFront: number;
    /** The same over the back. */
    readonly shoulderSlopeBack: number;
    /** Tape from the high point of the shoulder over the front down to the level of the chest. */
    readonly hpsToBust: number;
    /** The same tape from the chest straight on to the level of the waist. */
    readonly hpsToWaistFront: number;
    /** Tape from the high point of the shoulder over the back down to the level of the waist. */
    readonly hpsToWaistBack: number;
    /** Waist up to the armpit. */
    readonly waistToArmpit: number;
    /** Waist down to the hips. */
    readonly waistToHips: number;
    /** Waist down to the seat. */
    readonly waistToSeat: number;
    /** Outline of the side from the waist to the seat seen from the front, the mean of both sides. */
    readonly waistToSeatSide: number;
    /** Waist down to the level of the thigh girth. */
    readonly waistToUpperLeg: number;
    /** Along the skin from the front waist between the legs to the back one. */
    readonly crossSeam: number;
    /** The front part of `crossSeam`, down to the middle between the legs. */
    readonly crossSeamFront: number;
  }
}

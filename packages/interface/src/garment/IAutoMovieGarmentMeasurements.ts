import type { IAutoMovieVector3 } from "../geometry";

/**
 * Measurements and hanging point from the same neutral wearer surface.
 *
 * @todo Waits for the engine to fit cloth to curves the wearer declares. Then
 *   those curves replace the named measures here.
 */
export interface IAutoMovieGarmentMeasurements {
  /** Waist centre in the wearer's frame, metres. */
  readonly waist: IAutoMovieVector3;

  /** Finished surface measurements in metres except for shoulder slope. */
  readonly measures: IAutoMovieGarmentMeasurements.IMeasures;
}

export namespace IAutoMovieGarmentMeasurements {
  /** Horizontal tapes and vertical distances unless a surface path is specified. */
  export interface IMeasures {
    /** Narrowest trunk girth between the seat and armpits. */
    readonly waist: number;
    /** The part of `waist` behind the upright side plane through the waist centre. */
    readonly waistBack: number;
    /** Girth halfway between waist and seat. */
    readonly hips: number;
    /** Girth at the fullest part of the buttocks. */
    readonly seat: number;
    /** The part of `seat` behind the same side plane. */
    readonly seatBack: number;
    /** Mean of the fullest thigh girths below the crotch. */
    readonly upperLeg: number;
    /** Full chest girth. */
    readonly chest: number;
    /** Girth perpendicular to the neck at its midpoint. */
    readonly neck: number;
    /** Surface path across the back between shoulder tips. */
    readonly shoulderToShoulder: number;
    /** Mean descent from the neck to the shoulder tips in degrees. */
    readonly shoulderSlope: number;
    /** High shoulder point to chest. */
    readonly hpsToBust: number;
    /** High shoulder point to back waist. */
    readonly hpsToWaistBack: number;
    /** Waist to armpit. */
    readonly waistToArmpit: number;
    /** Waist to top hip. */
    readonly waistToHips: number;
    /** Waist to seat. */
    readonly waistToSeat: number;
    /** Outline of the side from waist to seat seen from the front, the mean of both sides. */
    readonly waistToSeatSide: number;
    /** Waist to the measured thigh level. */
    readonly waistToUpperLeg: number;
    /** Surface path from front waist through the crotch to back waist. */
    readonly crossSeam: number;
    /** Front waist to the centre between the legs along the same path. */
    readonly crossSeamFront: number;
  }
}

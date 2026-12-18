import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * The 6-pdr field gun's M1841 carriage, as the 1862 Ordnance Manual gives it
 * (pp. 68 and 74), in metres, kilograms and degrees. The gun stands on level
 * ground at `y = 0`, its axle across `X` at `z = 0`, its muzzle toward `+Z`.
 */
export const FIELD_GUN_CARRIAGE: Readonly<
  Record<
    | "trunnionHeight"
    | "trunnionBehind"
    | "trailContact"
    | "trailEnd"
    | "plates"
    | "elevation"
    | "depression"
    | "wheel"
    | "track"
    | "axle"
    | "arm"
    | "tyre"
    | "spokes"
    | "mass"
    | "wheelMass"
    | "axleMass",
    number
  >
> = {
  /**
   * The trunnions' axis above the ground, 43.1 in.
   */
  trunnionHeight: 43.1 * AutoMovieArchetypeUnits.INCH,
  /**
   * The trunnions' axis behind the axle-tree's, the piece in battery on level
   * ground, 0.5 in.
   */
  trunnionBehind: 0.5 * AutoMovieArchetypeUnits.INCH,
  /**
   * Between the points where the trail and the wheels touch the ground, 74.4
   * in.
   */
  trailContact: 74.4 * AutoMovieArchetypeUnits.INCH,
  /**
   * From the front of the wheels to the end of the trail, the piece in
   * battery, 116.6 in.
   */
  trailEnd: 116.6 * AutoMovieArchetypeUnits.INCH,
  /**
   * Between the insides of the trunnion-plates, 9.6 in.
   */
  plates: 9.6 * AutoMovieArchetypeUnits.INCH,
  /**
   * The gun's vertical field of fire above the horizontal, 12 degrees.
   */
  elevation: 12,
  /**
   * And below it, 8 degrees.
   */
  depression: 8,
  /**
   * The wheel's height, 57 in.
   */
  wheel: 57 * AutoMovieArchetypeUnits.INCH,
  /**
   * The track of the wheels, 60 in.
   */
  track: 60 * AutoMovieArchetypeUnits.INCH,
  /**
   * The axle-tree's whole length, 78.84 in.
   */
  axle: 78.84 * AutoMovieArchetypeUnits.INCH,
  /**
   * The axle-tree's arm at the shoulder, 3 in across.
   */
  arm: 3 * AutoMovieArchetypeUnits.INCH,
  /**
   * Wheel No. 1's tire, 2.75 in wide.
   */
  tyre: 2.75 * AutoMovieArchetypeUnits.INCH,
  /**
   * Wheel No. 1's spokes, 14.
   */
  spokes: 14,
  /**
   * The gun-carriage without wheels, 540 lb.
   */
  mass: 540 * AutoMovieArchetypeUnits.POUND,
  /**
   * One wheel, 180 lb.
   */
  wheelMass: 180 * AutoMovieArchetypeUnits.POUND,
  /**
   * Axle-tree No. 1, 116 lb, part of the carriage's 540.
   */
  axleMass: 116 * AutoMovieArchetypeUnits.POUND,
};

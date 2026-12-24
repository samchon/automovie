import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * The 6-pdr bronze field gun's tube, Model 1839-1844, as the 1862 Ordnance
 * Manual gives it (p. 19), in metres, kilograms and degrees.
 */
export const FIELD_GUN_TUBE: Readonly<
  Record<
    | "bore"
    | "boreLength"
    | "baseRing"
    | "whole"
    | "breech"
    | "swell"
    | "trunnion"
    | "trunnionLength"
    | "rimbases"
    | "trunnionToFace"
    | "mass"
    | "preponderance"
    | "vent",
    number
  >
> = {
  /**
   * The bore's diameter, 3.67 in.
   */
  bore: 3.67 * AutoMovieArchetypeUnits.INCH,
  /**
   * The bore's length, 57.5 in.
   */
  boreLength: 57.5 * AutoMovieArchetypeUnits.INCH,
  /**
   * From the rear of the base-ring to the face of the muzzle, 60 in.
   */
  baseRing: 60 * AutoMovieArchetypeUnits.INCH,
  /**
   * The whole length of the piece, 65.6 in; the cascabel is the rest behind
   * the base-ring.
   */
  whole: 65.6 * AutoMovieArchetypeUnits.INCH,
  /**
   * The base-ring's diameter, 10.3 in.
   */
  breech: 10.3 * AutoMovieArchetypeUnits.INCH,
  /**
   * The swell of the muzzle's diameter, twice its 4.125 in semi-diameter.
   */
  swell: 2 * 4.125 * AutoMovieArchetypeUnits.INCH,
  /**
   * The trunnions' diameter, 3.67 in.
   */
  trunnion: 3.67 * AutoMovieArchetypeUnits.INCH,
  /**
   * Each trunnion's length, 2.8 in.
   */
  trunnionLength: 2.8 * AutoMovieArchetypeUnits.INCH,
  /**
   * Between the rimbases, 9.5 in.
   */
  rimbases: 9.5 * AutoMovieArchetypeUnits.INCH,
  /**
   * From the trunnions' axis to the face of the muzzle, 34.91 in.
   */
  trunnionToFace: 34.91 * AutoMovieArchetypeUnits.INCH,
  /**
   * The piece's weight, 884 lb.
   */
  mass: 884 * AutoMovieArchetypeUnits.POUND,
  /**
   * Its preponderance, 47 lb: the weight the breech bears on a support at the
   * rear of the base-ring, the piece hung on its trunnions (p. 15).
   */
  preponderance: 47 * AutoMovieArchetypeUnits.POUND,
  /**
   * The vent's angle to the bore's axis, 80 degrees (p. 16): it "is in the vertical
   * plane passing through the axis, and makes an angle of 80째 with it. It enters the
   * bore at a distance from the bottom equal to one-fourth the diameter of the bore";
   * its outer end leans to the rear, the gunner's side (Gibbon, p. 306: "The vent of
   * most pieces being inclined to the rear").
   */
  vent: 80,
};

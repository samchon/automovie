import type { IAutoMovieHumanBodyAnatomy } from "../body/IAutoMovieHumanBodyAnatomy";

/**
 * One leg, measured standing.
 *
 * Thigh length, shank length and ankle height are vertical height intervals in
 * the same standing-surface datum. Their sum is the trochanterion height of
 * that leg, the top of the greater trochanter above the standing surface.
 *
 * A measure `IAutoMovieHumanBodyAnatomy` also declares (the right side there)
 * takes its range from that declaration, so no measure has two ranges.
 */
export interface IAutoMovieHumanLegIdentity {
  /**
   * Thigh length: trochanterion height minus tibiale height, the top of the
   * greater trochanter to the upper edge of the medial tibial condyle,
   * millimetres.
   *
   * Accepted range [60, 800].
   */
  thighLength: number;

  /**
   * Shank length: tibiale height minus lateral malleolus height, millimetres.
   *
   * Accepted range [60, 700].
   */
  shankLength: number;

  /**
   * Lateral malleolus height: the lateral malleolus landmark, the most
   * laterally prominent point of the fibula's lower end, above the standing
   * surface, millimetres (ANSUR II; women 62.7, SD 5.1, men 72.9, SD 5.7).
   *
   * Accepted range [15, 150].
   */
  ankleHeight: number;

  /**
   * Foot length: the back of the heel to the tip of the longest toe,
   * millimetres (ISO 8559-1 5.5.5; ANSUR II women 246.3, SD 12.4, men 271.2, SD
   * 13.1).
   *
   * Accepted range [50, 400].
   */
  footLength: number;

  /**
   * Foot breadth: the maximum breadth across the metatarsal heads, millimetres
   * (ISO 8559-1 5.5.6; ANSUR II women 92.7, SD 4.8, men 101.9, SD 5.2).
   *
   * Accepted range [20, 180].
   */
  footBreadth: number;

  /**
   * Navicular height: the navicular tuberosity, the bony prominence in front of
   * and below the medial malleolus, above the standing surface with full weight
   * on the foot, millimetres. Reported navicular heights are about 0.20 of foot
   * length in Dutch adults and 0.17 in Malawian adults (Stolwijk et al. 2013,
   * PLoS ONE 8(2):e57209), and lower in young children, 15.8 mm at 2 years and
   * 27.0 mm at 6 (Chang et al. 2012, Biomed Eng Online 11:76).
   *
   * Accepted range [5, 100].
   */
  navicularHeight: number;

  /**
   * Thigh circumference at the gluteal furrow, perpendicular to the thigh axis,
   * millimetres.
   *
   * Accepted range [120, 1300].
   */
  thighCircumference: number;

  /**
   * Lower thigh circumference at suprapatella, the upper border of the patella,
   * perpendicular to the thigh axis, millimetres, as ANSUR II measures it.
   */
  lowerThighCircumference: NonNullable<
    IAutoMovieHumanBodyAnatomy["lowerThighCircumference"]
  >;

  /** Maximum horizontal calf circumference, millimetres. */
  calfCircumference: NonNullable<
    IAutoMovieHumanBodyAnatomy["calfCircumference"]
  >;

  /** Minimum horizontal ankle circumference above the malleoli, millimetres. */
  ankleCircumference: NonNullable<
    IAutoMovieHumanBodyAnatomy["ankleCircumference"]
  >;

  /**
   * Hip flexion, the thigh raised forward, degrees. Goniometric, as in the CDC
   * normal joint range of motion study (Soucie et al. 2011, Haemophilia 17(3)):
   * means of 127 to 141 degrees by age and sex.
   *
   * Accepted range [0, 180].
   */
  hipFlexion: number;

  /**
   * Hip extension, the thigh carried backward, degrees; 13.5 to 28.3 in the
   * same study.
   *
   * Accepted range [0, 90].
   */
  hipExtension: number;

  /**
   * Knee flexion from full extension, degrees, before the thigh and calf meet.
   *
   * Accepted range [0, 180].
   */
  kneeFlexion: number;

  /**
   * Knee extension beyond straight, degrees; negative when the knee does not
   * straighten fully.
   *
   * Accepted range [-30, 30].
   */
  kneeHyperextension: number;

  /**
   * Ankle dorsiflexion, the foot raised, degrees.
   *
   * Accepted range [0, 60].
   */
  ankleDorsiflexion: number;

  /**
   * Ankle plantar flexion, the foot pointed, degrees.
   *
   * Accepted range [0, 100].
   */
  anklePlantarFlexion: number;
}

import type { IAutoMovieHumanLegIdentity } from "@automovie/interface";
import type { tags } from "typia";

import type { IAutoMovieHumanBodyAnatomySchema } from "./IAutoMovieHumanBodyAnatomySchema";

/**
 * Typia admission/schema metadata for IAutoMovieHumanLegIdentity. The canonical
 * shape belongs to interface; this refinement adds its existing ranges and
 * nested schema metadata. Import this schema type when generating validators or
 * schemas: the plain canonical type intentionally carries no typia dependency.
 */
export type IAutoMovieHumanLegIdentitySchema = IAutoMovieHumanLegIdentity & {
  /**
   * Thigh length: trochanterion height minus tibiale height, the top of the
   * greater trochanter to the upper edge of the medial tibial condyle,
   * millimetres.
   */
  thighLength: number & tags.Minimum<60> & tags.Maximum<800>;

  /** Shank length: tibiale height minus lateral malleolus height, millimetres. */
  shankLength: number & tags.Minimum<60> & tags.Maximum<700>;

  /**
   * Lateral malleolus height: the lateral malleolus landmark, the most
   * laterally prominent point of the fibula's lower end, above the standing
   * surface, millimetres (ANSUR II; women 62.7, SD 5.1, men 72.9, SD 5.7).
   */
  ankleHeight: number & tags.Minimum<15> & tags.Maximum<150>;

  /**
   * Foot length: the back of the heel to the tip of the longest toe,
   * millimetres (ISO 8559-1 5.5.5; ANSUR II women 246.3, SD 12.4, men 271.2, SD
   * 13.1).
   */
  footLength: number & tags.Minimum<50> & tags.Maximum<400>;

  /**
   * Foot breadth: the maximum breadth across the metatarsal heads, millimetres
   * (ISO 8559-1 5.5.6; ANSUR II women 92.7, SD 4.8, men 101.9, SD 5.2).
   */
  footBreadth: number & tags.Minimum<20> & tags.Maximum<180>;

  /**
   * Navicular height: the navicular tuberosity, the bony prominence in front of
   * and below the medial malleolus, above the standing surface with full weight
   * on the foot, millimetres. Reported navicular heights are about 0.20 of foot
   * length in Dutch adults and 0.17 in Malawian adults (Stolwijk et al. 2013,
   * PLoS ONE 8(2):e57209), and lower in young children, 15.8 mm at 2 years and
   * 27.0 mm at 6 (Chang et al. 2012, Biomed Eng Online 11:76).
   */
  navicularHeight: number & tags.Minimum<5> & tags.Maximum<100>;

  /**
   * Thigh circumference at the gluteal furrow, perpendicular to the thigh axis,
   * millimetres.
   */
  thighCircumference: number & tags.Minimum<120> & tags.Maximum<1300>;

  /**
   * Lower thigh circumference at suprapatella, the upper border of the patella,
   * perpendicular to the thigh axis, millimetres, as ANSUR II measures it.
   */
  lowerThighCircumference: NonNullable<
    IAutoMovieHumanBodyAnatomySchema["lowerThighCircumference"]
  >;

  /** Maximum horizontal calf circumference, millimetres. */
  calfCircumference: NonNullable<
    IAutoMovieHumanBodyAnatomySchema["calfCircumference"]
  >;

  /** Minimum horizontal ankle circumference above the malleoli, millimetres. */
  ankleCircumference: NonNullable<
    IAutoMovieHumanBodyAnatomySchema["ankleCircumference"]
  >;

  /**
   * Hip flexion, the thigh raised forward, degrees. Goniometric, as in the CDC
   * normal joint range of motion study (Soucie et al. 2011, Haemophilia 17(3)):
   * means of 127 to 141 degrees by age and sex.
   */
  hipFlexion: number & tags.Minimum<0> & tags.Maximum<180>;

  /**
   * Hip extension, the thigh carried backward, degrees; 13.5 to 28.3 in the
   * same study.
   */
  hipExtension: number & tags.Minimum<0> & tags.Maximum<90>;

  /** Knee flexion from full extension, degrees, before the thigh and calf meet. */
  kneeFlexion: number & tags.Minimum<0> & tags.Maximum<180>;

  /**
   * Knee extension beyond straight, degrees; negative when the knee does not
   * straighten fully.
   */
  kneeHyperextension: number & tags.Minimum<-30> & tags.Maximum<30>;

  /** Ankle dorsiflexion, the foot raised, degrees. */
  ankleDorsiflexion: number & tags.Minimum<0> & tags.Maximum<60>;

  /** Ankle plantar flexion, the foot pointed, degrees. */
  anklePlantarFlexion: number & tags.Minimum<0> & tags.Maximum<100>;
};

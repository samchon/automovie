import type { IAutoMovieHumanBodyAnatomy } from "../body/IAutoMovieHumanBodyAnatomy";

/**
 * One arm, measured hanging at the side.
 *
 * A measure `IAutoMovieHumanBodyAnatomy` also declares (the right side there)
 * takes its range from that declaration, so no measure has two ranges.
 */
export interface IAutoMovieHumanArmIdentity extends Required<
  Pick<
    IAutoMovieHumanBodyAnatomy,
    | "upperArmLength"
    | "forearmLength"
    | "upperArmCircumference"
    | "forearmCircumference"
    | "wristCircumference"
  >
> {
  /**
   * Hand length: the wrist crease at stylion to the tip of the middle finger,
   * millimetres (ANSUR II hand length; women 181.1, SD 10.1, men 193.3, SD
   * 9.9).
   *
   * @exclusiveMinimum 0
   */
  handLength: number;

  /**
   * Hand breadth across the heads of the second to fifth metacarpals,
   * millimetres (ANSUR II hand breadth; women 78.2, SD 3.8, men 88.3, SD 4.4).
   *
   * @exclusiveMinimum 0
   */
  handBreadth: number;

  /**
   * Palm length: stylion to the palmar crease at the base of the middle finger,
   * millimetres, as ANSUR II measures it (women 108.7, SD 5.9, men 116.5, SD
   * 6.2). It sets where the fingers begin: of two hands of one length, the one
   * with the longer palm has its knuckles farther from the wrist and shorter
   * fingers. The endpoint is the skin crease and no joint, so the knuckles keep
   * the place that they have beside the crease in the average hand.
   *
   * @exclusiveMinimum 0
   */
  palmLength: number;

  /**
   * Thumb length: the crease at the base of the thumb, over its
   * metacarpophalangeal joint, to the tip, millimetres, as the 1977 US child
   * survey measures it.
   *
   * @exclusiveMinimum 0
   */
  thumbLength: number;

  /**
   * Carrying angle: the angle in the frontal plane between the long axes of the
   * arm and the forearm with the elbow fully extended and the forearm
   * supinated, degrees, positive for valgus, the forearm turned away from the
   * body. Slightly varus at birth (-1.5), 6 degrees at 2 to 6 years and 11 from
   * 15 on, in 921 Thai children measured with a goniometer, and larger in girls
   * (8.5 against 6.9 over all ages; Kaewpornsawan et al. 2018, Siriraj Med J
   * 70(4):284-288).
   *
   * @minimum -30
   * @maximum 40
   */
  carryingAngle: number;

  /**
   * Shoulder flexion, the arm raised forward from hanging, degrees.
   * Goniometric, as in the CDC normal joint range of motion study (Soucie et
   * al. 2011, Haemophilia 17(3)): means of 164 to 179 degrees by age and sex.
   *
   * @minimum 0
   * @maximum 200
   */
  shoulderFlexion: number;

  /**
   * Elbow flexion from full extension, degrees; 143 to 153 in the same study.
   *
   * @minimum 0
   * @maximum 180
   */
  elbowFlexion: number;

  /**
   * Elbow extension beyond straight, degrees; negative when the elbow does not
   * straighten fully. Means run from -0.7 (men 45 to 69) to 6.8 (girls 2 to 8)
   * in the same study.
   *
   * @minimum -30
   * @maximum 30
   */
  elbowHyperextension: number;

  /**
   * Forearm pronation from the thumb-up neutral, degrees.
   *
   * @minimum 0
   * @maximum 120
   */
  forearmPronation: number;

  /**
   * Forearm supination from the thumb-up neutral, degrees.
   *
   * @minimum 0
   * @maximum 140
   */
  forearmSupination: number;

  /**
   * Fat over the back of the hand, millimetres: the dorsal superficial,
   * intermediate and deep fatty laminae over the metacarpals, measured by
   * ultrasound. It thins with age, about 4.3 mm in the 20s and 2.4 mm over 60,
   * which is why old hands show their knuckles, tendons and veins (Hung et al.
   * 2022, Aesthet Surg J 42(10):1119-1126).
   *
   * @minimum 0
   */
  dorsalHandFat: number;
}

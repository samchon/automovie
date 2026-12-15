import type {
  AutoMovieHumanSex,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { HUMAN_BODY_ANATOMY_ACROMIAL_HEIGHT_ON_STATURE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_ACROMIAL_HEIGHT_ON_STATURE";
import { HUMAN_BODY_ANATOMY_ACROSS_BACK_OVER_BIACROMIAL } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_ACROSS_BACK_OVER_BIACROMIAL";
import { HUMAN_BODY_ANATOMY_ANKLE_ON_CALF } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_ANKLE_ON_CALF";
import { HUMAN_BODY_ANATOMY_AXILLA_HEIGHT_ON_STATURE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_AXILLA_HEIGHT_ON_STATURE";
import { HUMAN_BODY_ANATOMY_BALL_OF_FOOT_ON_FOOT_LENGTH } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_BALL_OF_FOOT_ON_FOOT_LENGTH";
import { HUMAN_BODY_ANATOMY_BIACROMIAL_ON_STATURE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_BIACROMIAL_ON_STATURE";
import { HUMAN_BODY_ANATOMY_BIMALLEOLAR_ON_STATURE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_BIMALLEOLAR_ON_STATURE";
import { HUMAN_BODY_ANATOMY_BMI } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_BMI";
import { HUMAN_BODY_ANATOMY_CERVICALE_HEIGHT_ON_STATURE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_CERVICALE_HEIGHT_ON_STATURE";
import { HUMAN_BODY_ANATOMY_CHEST_BREADTH_ON_CHEST } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_CHEST_BREADTH_ON_CHEST";
import { HUMAN_BODY_ANATOMY_ELBOW_BREADTH_ON_FOREARM } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_ELBOW_BREADTH_ON_FOREARM";
import { HUMAN_BODY_ANATOMY_GLUTEAL_FURROW_ON_CROTCH } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_GLUTEAL_FURROW_ON_CROTCH";
import { HUMAN_BODY_ANATOMY_HAND_BREADTH_ON_HAND_CIRCUMFERENCE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_HAND_BREADTH_ON_HAND_CIRCUMFERENCE";
import { HUMAN_BODY_ANATOMY_HEEL_ON_FOOT_BREADTH } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_HEEL_ON_FOOT_BREADTH";
import { HUMAN_BODY_ANATOMY_KNEE_BREADTH_ON_KNEE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_KNEE_BREADTH_ON_KNEE";
import { HUMAN_BODY_ANATOMY_KYPHOTIC_ANGLE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_KYPHOTIC_ANGLE";
import { HUMAN_BODY_ANATOMY_LORDOTIC_ANGLE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_LORDOTIC_ANGLE";
import { HUMAN_BODY_ANATOMY_MEAN_AGE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_MEAN_AGE";
import { HUMAN_BODY_ANATOMY_SIDE_NECK_POINT_HEIGHT_ON_STATURE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_SIDE_NECK_POINT_HEIGHT_ON_STATURE";
import { HUMAN_BODY_ANATOMY_STATURE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_STATURE";
import { HUMAN_BODY_ANATOMY_SUPRASTERNALE_HEIGHT_ON_STATURE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_SUPRASTERNALE_HEIGHT_ON_STATURE";
import { HUMAN_BODY_ANATOMY_TAPE_FIELD } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_TAPE_FIELD";
import { HUMAN_BODY_ANATOMY_TAPE_ON_STATURE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_TAPE_ON_STATURE";
import { HUMAN_BODY_ANATOMY_THUMB_ON_HAND_BREADTH } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_THUMB_ON_HAND_BREADTH";
import { HUMAN_BODY_ANATOMY_TROCHANTERION_HEIGHT_ON_STATURE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_TROCHANTERION_HEIGHT_ON_STATURE";
import { HUMAN_BODY_ANATOMY_WAIST_HEIGHT_SHARE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_WAIST_HEIGHT_SHARE";
import { HUMAN_BODY_ANATOMY_WRIST_BREADTH_ON_WRIST } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_WRIST_BREADTH_ON_WRIST";
import { humanBodyAnatomyAdiposity } from "../../internal/body-anatomy/body-anatomy/humanBodyAnatomyAdiposity";
import { humanBodyAnatomyResolve } from "../../internal/body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanBodyAnatomySexCoordinate } from "../../internal/body-anatomy/body-anatomy/humanBodyAnatomySexCoordinate";
import { humanBodyAnatomySexOf } from "../../internal/body-anatomy/body-anatomy/humanBodyAnatomySexOf";

/**
 * The body's measures under their published names, every field of
 * `IAutoMovieHumanBodyAnatomy`: stature, tapes, segment lengths, skeletal
 * breadths, landmark heights and fat percentage, each the person's own measure
 * or the default its survey regression derives from the person's sex, stature
 * and tapes.
 *
 * A default follows the input that predicts the measure best in the survey: a
 * bone breadth the girth that wraps the same joint, a height the stature or the
 * crotch, a breadth of the foot or hand that segment's own measure. Every
 * coefficient is an ordinary least squares fit of the named survey's public
 * data by sex, listed with its source and its coefficient of determination in
 * `packages/human/docs/work/parameter-anatomy-survey.md`, and the trunk's
 * breadths and depths are reproduced by the survey readings under
 * `test/src/features/human/survey/`. At the chest, the natural waist and the
 * hip, the breadth, depth and girth defaults are held inside the range the
 * supplied measures leave in their box (`AutoMovieHumanBodyBox.place`), so a
 * default never causes a contradiction.
 */
export namespace AutoMovieHumanBodyAnatomy {
  /**
   * Every body measure of a person under its published name, supplied or
   * derived. A tape or length left unknown takes its survey line on the
   * person's stature and sex, and an unknown stature the sex's survey mean.
   *
   * @param params Public input.
   * @returns The person's measures, world millimetres and percent.
   */
  export function resolve(
    params: IAutoMovieHumanParameters,
  ): IAutoMovieHumanBodyMeasures {
    return humanBodyAnatomyResolve(params);
  }

  /**
   * The sex whose statistics a person's omitted measures follow: the person's,
   * else female.
   *
   * @param params Public input.
   */
  export function sexOf(params: IAutoMovieHumanParameters): AutoMovieHumanSex {
    return humanBodyAnatomySexOf(params);
  }

  /**
   * The construction's adiposity coordinate of a person, from the measured fat
   * percentage: the body mass index the percentage implies by Deurenberg et
   * al.'s relation (1991, Br J Nutr 65(2):105-114: percent fat = 1.2 BMI +
   * 0.23 age - 10.8 male - 5.4), at ANSUR 1988's mean age of the sex, as a z
   * score on ANSUR 1988's BMI distribution of the sex over 2.326, clamped to
   * the unit range: the survey the population ends are drawn from, so an end
   * at the 1st or 99th BMI percentile stands at minus or plus 1.
   *
   * @param measures The person's resolved measures.
   * @returns Adiposity coordinate, -1 to 1.
   */
  export function adiposity(measures: IAutoMovieHumanBodyMeasures): number {
    return humanBodyAnatomyAdiposity(measures);
  }

  /**
   * The construction's sex coordinate: the end of the person's sex, +1 for a
   * woman and -1 for a man, a table choice rather than a blend.
   *
   * @param measures The person's resolved measures.
   */
  export function sexCoordinate(measures: IAutoMovieHumanBodyMeasures): number {
    return humanBodyAnatomySexCoordinate(measures);
  }

  /** Mean age by sex, years; ANSUR 1988, 26.2 and 27.2 (`docs/sources/ansur-1988.md`). */
  export const MEAN_AGE = HUMAN_BODY_ANATOMY_MEAN_AGE;

  /** Body mass index mean and SD by sex, kg/m2; ANSUR 1988 working data, 23.34 (2.65) and 25.42 (3.00). */
  export const BMI = HUMAN_BODY_ANATOMY_BMI;

  /** Biacromial breadth on stature, mm; ANSUR 1988, R2 0.26 and 0.24. */
  export const BIACROMIAL_ON_STATURE = HUMAN_BODY_ANATOMY_BIACROMIAL_ON_STATURE;

  /** Acromial height on stature, mm; ANSUR II, R2 0.94 and 0.93 (`docs/sources/ansur-ii.md`). */
  export const ACROMIAL_HEIGHT_ON_STATURE = HUMAN_BODY_ANATOMY_ACROMIAL_HEIGHT_ON_STATURE;

  /** Cervicale height on stature, mm; ANSUR II, R2 0.97 and 0.97. */
  export const CERVICALE_HEIGHT_ON_STATURE = HUMAN_BODY_ANATOMY_CERVICALE_HEIGHT_ON_STATURE;

  /** Side neck point height (lateral neck height) on stature, mm; ANSUR 1988, R2 0.98 and 0.97. */
  export const SIDE_NECK_POINT_HEIGHT_ON_STATURE = HUMAN_BODY_ANATOMY_SIDE_NECK_POINT_HEIGHT_ON_STATURE;

  /** Suprasternale height on stature, mm; ANSUR 1988, R2 0.97 and 0.96. */
  export const SUPRASTERNALE_HEIGHT_ON_STATURE = HUMAN_BODY_ANATOMY_SUPRASTERNALE_HEIGHT_ON_STATURE;

  /**
   * Trochanterion height on stature, mm; ANSUR II, R2 0.74 and 0.72
   * (`docs/sources/ansur-ii.md`): the lower end of the span the natural waist
   * height is read on.
   */
  export const TROCHANTERION_HEIGHT_ON_STATURE = HUMAN_BODY_ANATOMY_TROCHANTERION_HEIGHT_ON_STATURE;

  /**
   * The natural waist's place on the span from trochanterion to cervicale,
   * women and men: ANSUR 1988, 0.3564 (SD 0.0335) and 0.3361 (0.0218), the
   * per-subject share's mean (`docs/sources/ansur-1988.md`). The default of an
   * unknown natural waist height is this share of the person's own span.
   */
  export const WAIST_HEIGHT_SHARE = HUMAN_BODY_ANATOMY_WAIST_HEIGHT_SHARE;

  /** Axilla height on stature, mm; ANSUR II. */
  export const AXILLA_HEIGHT_ON_STATURE = HUMAN_BODY_ANATOMY_AXILLA_HEIGHT_ON_STATURE;

  /** Chest breadth on chest circumference, mm; ANSUR 1988, R2 0.71 and 0.81. */
  export const CHEST_BREADTH_ON_CHEST = HUMAN_BODY_ANATOMY_CHEST_BREADTH_ON_CHEST;

  /**
   * Humerus biepicondylar breadth on the relaxed maximum forearm girth, mm;
   * Heinz et al. 2003, per side, R2 0.43 and 0.38.
   */
  export const ELBOW_BREADTH_ON_FOREARM = HUMAN_BODY_ANATOMY_ELBOW_BREADTH_ON_FOREARM;

  /** Bistyloid breadth on wrist girth, mm; Heinz et al. 2003, per side, R2 0.56 and 0.40. */
  export const WRIST_BREADTH_ON_WRIST = HUMAN_BODY_ANATOMY_WRIST_BREADTH_ON_WRIST;

  /** Femur biepicondylar breadth on knee girth, mm; Heinz et al. 2003, per side, R2 0.59 and 0.33. */
  export const KNEE_BREADTH_ON_KNEE = HUMAN_BODY_ANATOMY_KNEE_BREADTH_ON_KNEE;

  /** Bimalleolar breadth on stature, mm; ANSUR 1988, R2 0.30 and 0.27. */
  export const BIMALLEOLAR_ON_STATURE = HUMAN_BODY_ANATOMY_BIMALLEOLAR_ON_STATURE;

  /** Minimum ankle circumference on calf circumference, mm; ANSUR 1988, R2 0.61 and 0.64. */
  export const ANKLE_ON_CALF = HUMAN_BODY_ANATOMY_ANKLE_ON_CALF;

  /** Heel breadth on foot breadth, mm; ANSUR 1988, R2 0.34 and 0.31. */
  export const HEEL_ON_FOOT_BREADTH = HUMAN_BODY_ANATOMY_HEEL_ON_FOOT_BREADTH;

  /** Ball-of-foot length on foot length, mm; ANSUR II, R2 0.88 and 0.86. */
  export const BALL_OF_FOOT_ON_FOOT_LENGTH = HUMAN_BODY_ANATOMY_BALL_OF_FOOT_ON_FOOT_LENGTH;

  /** Gluteal furrow height on crotch height, mm; ANSUR 1988, R2 0.91 and 0.90. */
  export const GLUTEAL_FURROW_ON_CROTCH = HUMAN_BODY_ANATOMY_GLUTEAL_FURROW_ON_CROTCH;

  /** Hand breadth at metacarpale on hand circumference at metacarpale, mm; ANSUR 1988, R2 0.93 and 0.90. */
  export const HAND_BREADTH_ON_HAND_CIRCUMFERENCE = HUMAN_BODY_ANATOMY_HAND_BREADTH_ON_HAND_CIRCUMFERENCE;

  /** Thumb breadth on hand breadth, mm; ANSUR 1988, R2 0.33 and 0.32. */
  export const THUMB_ON_HAND_BREADTH = HUMAN_BODY_ANATOMY_THUMB_ON_HAND_BREADTH;

  /**
   * Thoracic kyphotic angle by sex, degrees, the default of an unknown one:
   * the surface-topography means of Bioengineering 2022 (PMC9774435) Table 4,
   * 50.1 (SD 8.2) women and 49.6 (8.6) men.
   */
  export const KYPHOTIC_ANGLE = HUMAN_BODY_ANATOMY_KYPHOTIC_ANGLE;

  /** Lumbar lordotic angle by sex, degrees, the default of an unknown one: same source, 44.0 (8.5) women and 34.9 (7.3) men. */
  export const LORDOTIC_ANGLE = HUMAN_BODY_ANATOMY_LORDOTIC_ANGLE;

  /** Mean stature by sex, mm, the default of an unknown height: ANSUR II, 1628.5 and 1756.2. */
  export const STATURE = HUMAN_BODY_ANATOMY_STATURE;

  /**
   * Ratio of the ISO 8559-1 5.4.3 across back shoulder width to the straight
   * breadth between the same shoulder points, read on the reference skins f1
   * and f2 by `test_human_anatomy_path` (395.6 over 355.4 and 401.7 over
   * 363.2): the default of an unknown across back width on the person's
   * biacromial breadth, since no survey takes the ISO path.
   */
  export const ACROSS_BACK_OVER_BIACROMIAL = HUMAN_BODY_ANATOMY_ACROSS_BACK_OVER_BIACROMIAL;

  /**
   * Each tape and length on stature, mm, the default of an unknown control:
   * ordinary least squares by sex on ANSUR 1988 (chest, below-bust chest,
   * natural waist, buttock, neck base, bustpoint breadth, natural waist back
   * length, neck to bust point, elbow, wrist and hand circumferences, the
   * proximal thigh just below the gluteal furrow, knee and calf
   * circumferences; the inseam as crotch height less lateral malleolus
   * height), ANSUR II (neck below the larynx, acromion-radiale,
   * radiale-stylion) and Heinz et al. 2003 (forearm). Girths follow stature weakly (R2 0.04 to 0.26), lengths strongly
   * (0.44 to 0.73). The relaxed mid-upper arm circumference, which no survey
   * with stature in hand takes relaxed, is NHANES 2015-2018's mean at 20 to 29
   * years over its mean stature (315 over 1626, 341 over 1758).
   */
  export const TAPE_ON_STATURE = HUMAN_BODY_ANATOMY_TAPE_ON_STATURE;

  /** The anatomy record's field for each body control it replaces. */
  export const TAPE_FIELD = HUMAN_BODY_ANATOMY_TAPE_FIELD;
}

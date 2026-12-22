import type { IAutoMovieHumanBodyAnatomy } from "@automovie/interface";

import type { HumanPopulationSurvey } from "./HumanPopulationSurvey";

/*
 * How a body measure reads from the survey: directly where the survey measures
 * its definition, by a published ratio where it measures the flexed girth only.
 */
export namespace HumanPopulationTapes {
  /*
   * A body measure the survey measures by its definition.
   */
  export type Direct = readonly [
    Exclude<keyof IAutoMovieHumanBodyAnatomy, "sex">,
    HumanPopulationSurvey.Variable,
  ];

  /*
   * A relaxed girth, the surveyed flexed girth of the same limb and the first
   * over the second.
   */
  export interface IRelaxed {
    /*
     * The relaxed girth.
     */
    key: "upperArmCircumference" | "forearmCircumference";

    /*
     * The surveyed flexed girth.
     */
    flexed: HumanPopulationSurvey.Variable;

    /*
     * Relaxed over flexed girth per sex.
     */
    ratio: Record<HumanPopulationSurvey.Sex, number>;
  }

  /*
   * Body measures whose definition the survey measures: the field and its
   * measure.
   */
  export const DIRECT: readonly Direct[] = [
    ["stature", "stature"],
    ["biacromialBreadth", "biacromial"],
    ["chestCircumference", "chest"],
    ["bustPointWidth", "bustSpan"],
    ["underbustCircumference", "underbust"],
    ["backNeckToWaist", "waistBackLength"],
    ["sideNeckToBustPoint", "neckToBustPoint"],
    ["waistCircumference", "waist"],
    ["hipCircumference", "buttock"],
    ["neckBaseCircumference", "neckBase"],
    ["neckCircumference", "neck"],
    ["upperArmLength", "acromionRadiale"],
    ["forearmLength", "radialeStylion"],
    ["elbowCircumference", "elbow"],
    ["wristCircumference", "wrist"],
    ["thighCircumference", "thigh"],
    ["kneeCircumference", "knee"],
    ["calfCircumference", "calf"],
    ["handCircumference", "handCircumference"],
  ];

  /*
   * Relaxed girths by the ratio of the means, cm, that one survey took of both
   * on the same people: 1,905 US Air Force women in 1968 and 2,420 US Air Force
   * flying personnel in 1967 (DOD-HDBK-743A, tables 15a, 16a, 69a and 70a).
   */
  export const RELAXED: readonly IRelaxed[] = [
    {
      key: "upperArmCircumference",
      flexed: "bicepsFlexed",
      ratio: { female: 25.61 / 26.79, male: 30.79 / 32.74 },
    },
    {
      key: "forearmCircumference",
      flexed: "forearmFlexed",
      ratio: { female: 23.48 / 24.98, male: 28.16 / 29.77 },
    },
  ];
}

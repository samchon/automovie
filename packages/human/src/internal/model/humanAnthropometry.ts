import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanError,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieModelProducts,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_PARAMETER_FIELDS } from "../parameter-resolution/HUMAN_PARAMETER_FIELDS";
import { estimateHumanBody } from "../parameter-resolution/estimateHumanBody";
import { readHumanParameterGroup } from "../parameter-resolution/readHumanParameterGroup";
import { HUMAN_TAPE_LAW } from "./HUMAN_TAPE_LAW";
import { predictHumanMeasures } from "./predictHumanMeasures";
import { settleHumanMeasures } from "./settleHumanMeasures";

/**
 * Report measured sites before any construction defaults are applied.
 *
 * A tape that cannot enclose its own calipers is reported at the nearest length
 * that can, with a warning that names both. An observation or a prior that cannot
 * be read is a warning too, and the site counts as missing.
 */
export function humanAnthropometry(
  given: IAutoMovieHumanBodyAnatomy,
  prior?: IAutoMovieHumanSurveyPrior,
): IAutoMovieResult<IAutoMovieModelProducts.IAnthropometry, IAutoMovieHumanError, null> {
  const { measures: { body: { anatomy } }, findings } = settleHumanMeasures(
    { body: { anatomy: given } },
    [HUMAN_TAPE_LAW],
    predictHumanMeasures,
  );
  const predictions: Map<keyof IAutoMovieHumanBodyAnatomy, AutoMovieHumanParameters.IPrediction> = new Map();
  const missing: Map<keyof IAutoMovieHumanBodyAnatomy, string> = new Map();
  let observed: IAutoMovieHumanBodyAnatomy;
  let errors: readonly IAutoMovieHumanError[] = [];
  if (prior === undefined) {
    const unread: IAutoMovieHumanError[] = [];
    const group: typeof HUMAN_PARAMETER_FIELDS.body.fields.anatomy =
      HUMAN_PARAMETER_FIELDS.body.fields.anatomy;
    observed = readHumanParameterGroup(
      anatomy, group.fields, "$.body.anatomy", false, unread, group.check,
    ) ?? {};
    errors = unread;
  } else {
    const estimate: ReturnType<typeof estimateHumanBody> = estimateHumanBody(
      anatomy,
      prior,
    );
    errors = estimate.success ? (estimate.warnings ?? []) : estimate.errors;
    observed = estimate.value.observed;
    for (const item of estimate.value.inferred) predictions.set(item.key, item);
    for (const item of estimate.value.missing)
      missing.set(item.key, item.reason);
  }
  const warnings: IAutoMovieHumanError[] =
    [
      ...findings,
      ...errors.map((error): IAutoMovieHumanError => ({ ...error, severity: "warning" })),
    ];
  function measure(
    key: Exclude<keyof IAutoMovieHumanBodyAnatomy, "sex">,
  ): IAutoMovieModelProducts.IAnthropometry["stature"] {
    const value: number | undefined = observed[key];
    if (value !== undefined) return { type: "observed", value };
    const item: AutoMovieHumanParameters.IPrediction | undefined = predictions.get(
      key,
    );
    return item === undefined
      ? { type: "missing", reason: missing.get(key) ?? "No survey prior." }
      : {
          type: "estimated",
          value: item.value,
          source: "ANSUR 1988, joint distribution of the measures",
        };
  }
  return {
    success: true,
    ...(warnings.length ? { warnings } : {}),
    value: {
      sex: observed.sex === undefined
        ? { type: "missing", reason: "Sex requires an observation." }
        : { type: "observed", value: observed.sex },
      stature: measure("stature"),
      chestCircumference: measure("chestCircumference"),
      underbustCircumference: measure("underbustCircumference"),
      waistCircumference: measure("waistCircumference"),
      highHipCircumference: measure("highHipCircumference"),
      hipCircumference: measure("hipCircumference"),
      neckBaseCircumference: measure("neckBaseCircumference"),
      neckCircumference: measure("neckCircumference"),
      bustPointWidth: measure("bustPointWidth"),
      backNeckToWaist: measure("backNeckToWaist"),
      acrossBackShoulderWidth: measure("acrossBackShoulderWidth"),
      sideNeckToBustPoint: measure("sideNeckToBustPoint"),
      upperArmLength: measure("upperArmLength"),
      forearmLength: measure("forearmLength"),
      upperArmCircumference: measure("upperArmCircumference"),
      axillaryArmCircumference: measure("axillaryArmCircumference"),
      elbowCircumference: measure("elbowCircumference"),
      forearmCircumference: measure("forearmCircumference"),
      wristCircumference: measure("wristCircumference"),
      forearmBreadth: measure("forearmBreadth"),
      forearmDepth: measure("forearmDepth"),
      wristSkinBreadth: measure("wristSkinBreadth"),
      wristDepth: measure("wristDepth"),
      handCircumference: measure("handCircumference"),
      inseam: measure("inseam"),
      thighCircumference: measure("thighCircumference"),
      lowerThighCircumference: measure("lowerThighCircumference"),
      kneeCircumference: measure("kneeCircumference"),
      calfCircumference: measure("calfCircumference"),
      biacromialBreadth: measure("biacromialBreadth"),
      acromialHeight: measure("acromialHeight"),
      cervicaleHeight: measure("cervicaleHeight"),
      sideNeckPointHeight: measure("sideNeckPointHeight"),
      suprasternaleHeight: measure("suprasternaleHeight"),
      axillaHeight: measure("axillaHeight"),
      chestBreadth: measure("chestBreadth"),
      chestDepth: measure("chestDepth"),
      waistHeight: measure("waistHeight"),
      waistBreadth: measure("waistBreadth"),
      waistDepth: measure("waistDepth"),
      hipBreadth: measure("hipBreadth"),
      buttockDepth: measure("buttockDepth"),
      bideltoidBreadth: measure("bideltoidBreadth"),
      bicristalBreadth: measure("bicristalBreadth"),
      elbowBreadth: measure("elbowBreadth"),
      wristBreadth: measure("wristBreadth"),
      kneeBreadth: measure("kneeBreadth"),
      bimalleolarBreadth: measure("bimalleolarBreadth"),
      ankleCircumference: measure("ankleCircumference"),
      heelBreadth: measure("heelBreadth"),
      ballOfFootLength: measure("ballOfFootLength"),
      ballOfFootCircumference: measure("ballOfFootCircumference"),
      heelAnkleCircumference: measure("heelAnkleCircumference"),
      instepLength: measure("instepLength"),
      glutealFurrowHeight: measure("glutealFurrowHeight"),
      midpatellaHeight: measure("midpatellaHeight"),
      calfHeight: measure("calfHeight"),
      crotchLength: measure("crotchLength"),
      posteriorCrotchLength: measure("posteriorCrotchLength"),
      kyphoticAngle: measure("kyphoticAngle"),
      lordoticAngle: measure("lordoticAngle"),
      craniovertebralAngle: measure("craniovertebralAngle"),
      thumbBreadth: measure("thumbBreadth"),
      bodyFatPercentage: measure("bodyFatPercentage"),
    },
  };
}

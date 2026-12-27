import type { AutoMovieHumanSex, IAutoMovieHumanParameters } from "@automovie/interface";

import { estimateHumanMeasures } from "../../measure-estimate/estimateHumanMeasures";
import { readHumanMeasures } from "../../measure-estimate/readHumanMeasures";
import { HUMAN_BODY_ANATOMY_MEAN_AGE } from "../body-anatomy/HUMAN_BODY_ANATOMY_MEAN_AGE";
import { humanBodyAnatomySexOf } from "../body-anatomy/humanBodyAnatomySexOf";
import { humanMassOfFat } from "./humanMassOfFat";

/**
 * The mass in kg that the stated share of fat gives a person whose trunk was not taped, and
 * the age in years at which it does, or `null` where the share is not stated or not needed.
 *
 * The relation is a straight line, so a low share at a high age gives a mass of zero or less.
 * Such a mass says nothing of the body.
 */
export function readHumanMassOfFat(
  params: IAutoMovieHumanParameters,
): { readonly mass: number; readonly age: number } | null {
  const { anatomy: { bodyFatPercentage, waistCircumference, hipCircumference }, ageYears } = params.body;
  if (bodyFatPercentage === undefined || waistCircumference !== undefined || hipCircumference !== undefined) return null;
  const sex: AutoMovieHumanSex = humanBodyAnatomySexOf(params);
  const age: number = ageYears ?? HUMAN_BODY_ANATOMY_MEAN_AGE[sex === "male" ? 1 : 0];
  const stature: number = estimateHumanMeasures(readHumanMeasures(params), sex, ageYears).stature.value;
  return { mass: humanMassOfFat(bodyFatPercentage, sex, stature, age), age };
}

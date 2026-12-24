import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanSurveyPrior,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_INFERENCE_POLICY_VERSION } from "./HUMAN_INFERENCE_POLICY_VERSION";
import { HUMAN_PARAMETER_FIELDS } from "./HUMAN_PARAMETER_FIELDS";
import { HUMAN_PARAMETER_SCHEMA_VERSION } from "./HUMAN_PARAMETER_SCHEMA_VERSION";
import { HUMAN_SURVEY_MODELS } from "./HUMAN_SURVEY_MODELS";
import { HUMAN_SURVEY_SUPPORT } from "./HUMAN_SURVEY_SUPPORT";
import type { IHumanSurveyModel } from "./IHumanSurveyModel";
import type { IHumanSurveySupport } from "./IHumanSurveySupport";
import { humanBodyParameterConstraints } from "./humanBodyParameterConstraints";

/** Infer missing sites from admitted observations and covariates. Without covariates every missing site stays so. */
export function inferHumanBody(
  observed: IAutoMovieHumanBodyAnatomy,
  covariates: IAutoMovieHumanSurveyPrior | null,
  path: string,
  selected?: HumanSurveyDimension,
): AutoMovieHumanParameters.IBodyEstimate {
  const group: typeof HUMAN_PARAMETER_FIELDS.body.fields.anatomy =
    HUMAN_PARAMETER_FIELDS.body.fields.anatomy;
  const { sex, stature }: IAutoMovieHumanBodyAnatomy = observed;
  const mass: number | undefined = covariates === null
    ? undefined
    : covariates.type === "mass"
      ? covariates.massKg
      : stature === undefined
        ? undefined
        : covariates.bmi * (stature / 1000) * (stature / 1000);
  const anatomy: IAutoMovieHumanBodyAnatomy = { ...observed };
  const inferred: AutoMovieHumanParameters.IPrediction[] = [];
  const missing: AutoMovieHumanParameters.IUnresolved[] = [];
  const support: Map<IHumanSurveySupport, "age" | "size" | "supported"> = new Map();
  for (
    const key of
    selected === undefined
      ? Object.keys(group.fields) as (keyof IAutoMovieHumanBodyAnatomy)[]
      : [selected]
  ) {
    if (observed[key] !== undefined) continue;
    if (covariates === null) {
      missing.push({ key, reason: "covariates" });
      continue;
    }
    const age: number = covariates.ageYears;
    const model: IHumanSurveyModel | undefined = HUMAN_SURVEY_MODELS[key];
    if (key === "sex" || key === "stature" || model === undefined) {
      missing.push({ key, reason: "unmodelled" });
      continue;
    }
    if (sex === undefined || stature === undefined || mass === undefined) {
      missing.push({ key, reason: "covariates" });
      continue;
    }
    const population: IHumanSurveySupport = HUMAN_SURVEY_SUPPORT[model.survey][sex];
    let status: "age" | "size" | "supported" | undefined = support.get(
      population,
    );
    if (status === undefined) {
      const delta: number = stature - population.stature;
      const residual: number = mass -
        population.mass -
        population.slope * delta;
      status = age < population.age[0] || age > population.age[1] || population.excluded?.includes(age)
        ? "age"
        : Math.hypot(delta / population.statureRms, residual / population.residualRms) <= population.radius
          ? "supported"
          : "size";
      support.set(population, status);
    }
    if (status !== "supported") {
      missing.push({ key, reason: status });
      continue;
    }
    const [offset, heightSlope, massSlope, rmseMm, p95Mm]: IHumanSurveyModel[typeof sex] = model[sex];
    const value: number = offset + heightSlope * stature + massSlope * mass;
    // On each fixed survey disk, the complete affine image fits the field
    // domain. The interval regression test verifies all models together.
    anatomy[key] = value;
    inferred.push(
      Object.freeze({
        key,
        value,
        survey: model.survey,
        column: model.column,
        samples: population.samples,
        validation: population.validation,
        rmseMm,
        p95Mm,
      }),
    );
  }

  // Only independent observations can disprove a trial estimate. Never move
  // an observation to accommodate a population mean.
  for (;;) {
    const contradicting: readonly string[] = humanBodyParameterConstraints(anatomy, path, [])[0] ??
      [];
    const index: number = contradicting.reduce(
      (found: number, key: string): number =>
        found >= 0
          ? found
          : inferred.findIndex(
              (item: AutoMovieHumanParameters.IPrediction): boolean => item.key === key,
            ),
      -1,
    );
    if (index < 0) break;
    const [removed] = inferred.splice(index, 1);
    delete anatomy[removed!.key];
    missing.push({ key: removed!.key, reason: "conflict" });
  }
  for (const item of missing) Object.freeze(item);
  const estimate: Omit<AutoMovieHumanParameters.IBodyEstimate, "identity"> = {
    schema: HUMAN_PARAMETER_SCHEMA_VERSION,
    policy: HUMAN_INFERENCE_POLICY_VERSION,
    observed,
    prior: covariates === null ? null : Object.freeze(covariates),
    inferred: Object.freeze(inferred),
    missing: Object.freeze(missing),
  };
  return Object.freeze({ ...estimate, identity: JSON.stringify(estimate) });
}

// These dimensions have no cross-field constraints with other predictions.
type HumanSurveyDimension =
  | "chestBreadth" | "chestDepth" | "axillaryArmCircumference"
  | "calfCircumference" | "thighCircumference";

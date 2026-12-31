import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanError,
  IAutoMovieHumanSurveyPrior,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_MEASURE_TABLE } from "../measure-estimate/HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "../measure-estimate/HumanMeasureName";
import { estimateHumanMeasures } from "../measure-estimate/estimateHumanMeasures";
import { humanMassFromBmi } from "../measure-estimate/humanMassFromBmi";
import { prepareHumanMeasureSystem } from "../measure-estimate/prepareHumanMeasureSystem";
import { readHumanMeasures } from "../measure-estimate/readHumanMeasures";
import { readHumanStature } from "../measure-estimate/readHumanStature";
import { HUMAN_INFERENCE_POLICY_VERSION } from "./HUMAN_INFERENCE_POLICY_VERSION";
import { HUMAN_PARAMETER_FIELDS } from "./HUMAN_PARAMETER_FIELDS";
import { HUMAN_PARAMETER_SCHEMA_VERSION } from "./HUMAN_PARAMETER_SCHEMA_VERSION";
import { humanBodyParameterConstraints } from "./humanBodyParameterConstraints";
import { humanParameterError } from "./humanParameterError";
import { noteUnusualHumanMeasures } from "./noteUnusualHumanMeasures";

/**
 * Infer missing sites from all admitted observations and the mass together. Without a sex or
 * covariates every missing site stays so, since no population is chosen silently.
 */
export function inferHumanBody(
  observed: IAutoMovieHumanBodyAnatomy,
  covariates: IAutoMovieHumanSurveyPrior | null,
  path: string,
  selected?: keyof IAutoMovieHumanBodyAnatomy,
  notes?: IAutoMovieHumanError[],
): AutoMovieHumanParameters.IBodyEstimate {
  const group: typeof HUMAN_PARAMETER_FIELDS.body.fields.anatomy =
    HUMAN_PARAMETER_FIELDS.body.fields.anatomy;
  const { sex }: IAutoMovieHumanBodyAnatomy = observed;
  const shoulderNotes: IAutoMovieConstructionDiagnostic[] = [];
  const system = prepareHumanMeasureSystem();
  let known: Partial<Record<HumanMeasureName, number>>;
  if (covariates !== null && sex !== undefined) {
    const { ageYears }: IAutoMovieHumanSurveyPrior = covariates;
    const params = { body: { anatomy: observed, ageYears } };
    const mass: number = covariates.type === "mass"
      ? covariates.massKg
      : humanMassFromBmi(covariates.bmi, readHumanStature(params, sex));
    known =
      readHumanMeasures(params, { extra: { mass }, notes: shoulderNotes, system });
  } else {
    known =
      readHumanMeasures({ body: { anatomy: observed } }, { notes: shoulderNotes });
  }
  // Preserve the actual support of the solve. Mass may already have
  // been converted from BMI using a preliminary stature estimate.
  const limits: Partial<Record<HumanMeasureName, number>> = {};
  const estimates: ReturnType<typeof estimateHumanMeasures> | null =
    covariates === null || sex === undefined ||
      (selected !== undefined && (observed[selected] !== undefined || !Object.hasOwn(HUMAN_MEASURE_TABLE.female, selected)))
      ? null
      : estimateHumanMeasures(known, sex, covariates.ageYears, system,
          selected === undefined ? undefined : [selected as HumanMeasureName],
          notes && ((name, effective): void => { limits[name] = effective; }));
  if (notes !== undefined) {
    notes.push(...noteUnusualHumanMeasures(observed, covariates, path, limits, known.mass));
    for (const diagnostic of shoulderNotes) {
      notes.push({
        ...humanParameterError(
          "measurement",
          `${path}.${diagnostic.contract}`,
          "an across-back shoulder width reachable by the stated shoulder heights",
          diagnostic.detail,
          observed.acrossBackShoulderWidth,
        ),
        severity: "warning",
      });
    }
  }
  const anatomy: IAutoMovieHumanBodyAnatomy = { ...observed };
  const inferred: AutoMovieHumanParameters.IPrediction[] = [];
  const missing: AutoMovieHumanParameters.IUnresolved[] = [];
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
    if (!Object.hasOwn(HUMAN_MEASURE_TABLE.female, key)) {
      missing.push({ key, reason: "unmodelled" });
      continue;
    }
    if (estimates === null) {
      missing.push({ key, reason: "covariates" });
      continue;
    }
    const { value, deviation } = estimates[key as Site & HumanMeasureName];
    if (!(0 < value && value < Infinity)) {
      missing.push({ key: key as Site, reason: "conflict" });
      continue;
    }
    anatomy[key as Site] = value;
    inferred.push(
      Object.freeze({ key: key as Site, value, deviationMm: deviation }),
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

type Site = AutoMovieHumanParameters.IPrediction["key"];

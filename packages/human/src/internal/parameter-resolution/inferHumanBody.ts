import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanSurveyPrior,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_MEASURE_TABLE } from "../measure-estimate/HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "../measure-estimate/HumanMeasureName";
import { estimateHumanMeasures } from "../measure-estimate/estimateHumanMeasures";
import { readHumanMeasures } from "../measure-estimate/readHumanMeasures";
import { HUMAN_INFERENCE_POLICY_VERSION } from "./HUMAN_INFERENCE_POLICY_VERSION";
import { HUMAN_PARAMETER_FIELDS } from "./HUMAN_PARAMETER_FIELDS";
import { HUMAN_PARAMETER_SCHEMA_VERSION } from "./HUMAN_PARAMETER_SCHEMA_VERSION";
import { humanBodyParameterConstraints } from "./humanBodyParameterConstraints";

/**
 * Infer missing sites from all admitted observations and the mass together. Without a sex or
 * covariates every missing site stays so, since no population is chosen silently.
 */
export function inferHumanBody(
  observed: IAutoMovieHumanBodyAnatomy,
  covariates: IAutoMovieHumanSurveyPrior | null,
  path: string,
  selected?: keyof IAutoMovieHumanBodyAnatomy,
): AutoMovieHumanParameters.IBodyEstimate {
  const group: typeof HUMAN_PARAMETER_FIELDS.body.fields.anatomy =
    HUMAN_PARAMETER_FIELDS.body.fields.anatomy;
  const { sex }: IAutoMovieHumanBodyAnatomy = observed;
  let known: Partial<Record<HumanMeasureName, number>> = readHumanMeasures({ body: { anatomy: observed } });
  if (covariates !== null && sex !== undefined) {
    const stature: number = estimateHumanMeasures(known, sex).stature.value;
    const mass: number = covariates.type === "mass"
      ? covariates.massKg
      : (covariates.bmi * stature * stature) / 1e6;
    known = readHumanMeasures({ body: { anatomy: observed } }, { extra: { mass } });
  }
  const estimates: ReturnType<typeof estimateHumanMeasures> | null =
    covariates === null || sex === undefined ? null : estimateHumanMeasures(known, sex);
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
    anatomy[key as Site] = value;
    inferred.push(Object.freeze({ key: key as Site, value, deviationMm: deviation }));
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

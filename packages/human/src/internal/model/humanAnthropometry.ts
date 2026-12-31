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
    errors = estimate.success
      ? (estimate.warnings ?? [])
      : [...estimate.errors, ...(estimate.warnings ?? [])];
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
          source: key === "biacromialBreadth" && observed.acrossBackShoulderWidth !== undefined && item.deviationMm === 0
            ? "Shoulder breadth derived from the across-back chord and shoulder heights. No independent uncertainty is available."
            : `ANSUR 1988 joint model with supplementary surveys and stature-dependent growth where applicable, ${observed.sex}, ${prior!.type} prior at age ${prior!.ageYears}. Conditional adult standard deviation ${item.deviationMm} mm.`,
        };
  }
  return {
    success: true,
    ...(warnings.length ? { warnings } : {}),
    value: {
      sex: observed.sex === undefined
        ? { type: "missing", reason: "Sex requires an observation." }
        : { type: "observed", value: observed.sex },
      ...Object.fromEntries(
        (Object.keys(HUMAN_PARAMETER_FIELDS.body.fields.anatomy.fields) as (keyof IAutoMovieHumanBodyAnatomy)[])
          .filter((key) => key !== "sex")
          .map((key) => [key, measure(key)]),
      ),
    } as IAutoMovieModelProducts.IAnthropometry,
  };
}

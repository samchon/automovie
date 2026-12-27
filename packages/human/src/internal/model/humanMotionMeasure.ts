import type {
  IAutoMovieBodyMeasure,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanError,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieModelProducts,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanParameterError } from "../parameter-resolution/humanParameterError";
import { HUMAN_MEASURES } from "./HUMAN_MEASURES";
import type { HumanMeasureOf } from "./HumanMeasureOf";
import type { IHumanMeasure } from "./IHumanMeasure";
import { humanBodyMeasure } from "./humanBodyMeasure";
import { humanPairMeasure } from "./humanPairMeasure";
import { humanStandingPositions } from "./humanStandingPositions";

/** Read every measure of a person whose skeleton and dimensions stand. */
export function humanMotionMeasure(
  skeleton: IAutoMovieHumanSharedSkeleton,
  anatomy: IAutoMovieModelProducts.IAnthropometry,
  prior: IAutoMovieHumanSurveyPrior | undefined,
  extremities: IAutoMovieHumanExtremityDimensions | undefined,
  headCircumference: number,
  massKg?: number,
  generated?: IAutoMovieHumanBodyMeasures,
): IAutoMovieResult<IAutoMovieBodyMeasure, IAutoMovieHumanError, null> {
  const errors: IAutoMovieHumanError[] = [];
  const warnings: IAutoMovieHumanError[] = [];
  const positions = humanStandingPositions(skeleton);
  const value = {} as IAutoMovieBodyMeasure;
  function collect(
    name: keyof IAutoMovieBodyMeasure,
    input: Parameters<typeof humanBodyMeasure>[0],
  ): void {
    const result = humanBodyMeasure(input);
    warnings.push(...result.warnings ?? []);
    if (result.success) value[name] = result.value;
    else errors.push(...result.errors);
  }
  for (
    const name of
    Object.keys(HUMAN_MEASURES) as (keyof typeof HUMAN_MEASURES)[]
  ) {
    const row: IHumanMeasure = HUMAN_MEASURES[name];
    switch (row.type) {
      case "joint":
        collect(name, {
          type: "standing",
          name: name as HumanMeasureOf<"joint">,
          positions,
        });
        break;
      case "tape": {
        const key = row.field;
        const item = anatomy[key];
        const mm = item.type === "missing" ? generated?.[key] : item.value;
        if (mm === undefined && item.type === "missing")
          errors.push(humanParameterError("constraint", "$.body.anatomy." + key, key, item.reason));
        else collect(name, { type: "tape", name: name as HumanMeasureOf<"tape">, anatomy: { [key]: mm } });
        break;
      }
      case "head":
        collect(name, {
          type: "head",
          name: name as HumanMeasureOf<"head">,
          value: headCircumference,
        });
        break;
      case "pair":
        collect(name, {
          type: "pair",
          name: name as HumanMeasureOf<"pair">,
          left: humanPairMeasure(extremities, row, "left"),
          right: humanPairMeasure(extremities, row, "right"),
        });
        break;
      case "mass":
        collect(name, {
          type: "mass",
          massKg,
          prior,
          stature: anatomy.stature.type === "missing"
            ? undefined
            : anatomy.stature.value,
        });
    }
  }
  if (errors.length) return { success: false, value: null, errors, warnings };
  return { success: true, value, warnings };
}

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

import { humanFootPlacesAnkle } from "../foot/foot-places/humanFootPlacesAnkle";
import { humanParameterError } from "../parameter-resolution/humanParameterError";
import { STATIONS } from "./STATIONS";
import { TAPES } from "./TAPES";
import { humanBodyMeasure } from "./humanBodyMeasure";
import { humanStandingPositions } from "./humanStandingPositions";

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
  for (const name of Object.keys(STATIONS) as (keyof typeof STATIONS)[])
    collect(name, { type: "standing", name, positions });
  for (const name of Object.keys(TAPES) as (keyof typeof TAPES)[]) {
    const key = TAPES[name];
    const item = anatomy[key];
    const mm = item.type === "missing" ? generated?.[key] : item.value;
    if (mm === undefined && item.type === "missing")
      errors.push(humanParameterError("constraint", "$.body.anatomy." + key, key, item.reason));
    else collect(name, { type: "tape", name, anatomy: { [key]: mm } });
  }
  collect("mass", {
    type: "mass",
    massKg,
    prior,
    stature: anatomy.stature.type === "missing"
      ? undefined
      : anatomy.stature.value,
  });
  collect("headRadius", {
    type: "headRadius",
    circumference: headCircumference,
  });
  const { hands, feet } = extremities ?? {};
  collect("handBreadth", {
    type: "pair",
    name: "handBreadth",
    left: hands?.left.handBreadth,
    right: hands?.right.handBreadth,
  });
  for (const name of ["footBreadth", "footLength"] as const)
    collect(name, { type: "pair", name, left: feet?.left[name], right: feet?.right[name] });
  if (errors.length) return { success: false, value: null, errors };
  value.heel =
    humanFootPlacesAnkle((feet!.left.footLength + feet!.right.footLength) / 2) / 1000;
  return { success: true, value, warnings };
}

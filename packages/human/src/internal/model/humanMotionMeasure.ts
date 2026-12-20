import type {
  AutoMovieHumanJointName,
  IAutoMovieBodyMeasure,
  IAutoMovieHumanError,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootPlacesAnkle } from "../foot/foot-places/humanFootPlacesAnkle";
import { humanParameterError } from "../parameter-resolution/humanParameterError";
import { STATIONS } from "./STATIONS";
import { TAPES } from "./TAPES";
import { humanBodyMeasure } from "./humanBodyMeasure";

export function humanMotionMeasure(
  skeleton: IAutoMovieHumanSharedSkeleton,
  anatomy: IAutoMovieModelProducts.IAnthropometry,
  prior: IAutoMovieHumanSurveyPrior | undefined,
  extremities: IAutoMovieHumanExtremityDimensions | undefined,
  headCircumference: number,
  massKg?: number,
): IAutoMovieResult<IAutoMovieBodyMeasure, IAutoMovieHumanError, null> {
  const errors: IAutoMovieHumanError[] = [];
  const positions: Map<AutoMovieHumanJointName, IAutoMovieVector3> = new Map();
  for (const line of skeleton.centerlines)
    for (const [index, station] of line.stations.entries())
      for (const joint of station.joints)
        positions.set(joint, joint.endsWith("MiddleDistal") ? line.stations[index + 1]!.position : station.position);
  const value = {} as IAutoMovieBodyMeasure;
  function collect(name: keyof IAutoMovieBodyMeasure, input: Parameters<typeof humanBodyMeasure>[0]): void {
    const result = humanBodyMeasure(input);
    if (result.success) value[name] = result.value;
    else errors.push(...result.errors);
  }
  for (const name of Object.keys(STATIONS) as (keyof typeof STATIONS)[])
    collect(name, { type: "standing", name, positions });
  for (const name of Object.keys(TAPES) as (keyof typeof TAPES)[]) {
    const key = TAPES[name];
    const item = anatomy[key];
    if (item.type === "missing")
      errors.push(humanParameterError("constraint", "$.body.anatomy." + key, key, item.reason));
    else collect(name, { type: "tape", name, anatomy: { [key]: item.value } });
  }
  collect("mass", { type: "mass", massKg, prior,
    stature: anatomy.stature.type === "missing" ? undefined : anatomy.stature.value });
  collect("headRadius", { type: "headRadius", circumference: headCircumference });
  const { hands, feet } = extremities ?? {};
  collect("handBreadth", { type: "pair", name: "handBreadth",
    left: hands?.left.handBreadth, right: hands?.right.handBreadth });
  for (const name of ["footBreadth", "footLength"] as const)
    collect(name, { type: "pair", name, left: feet?.left[name], right: feet?.right[name] });
  if (errors.length) return { success: false, value: null, errors };
  value.heel = humanFootPlacesAnkle((feet!.left.footLength + feet!.right.footLength) / 2) / 1000;
  return { success: true, value };
}

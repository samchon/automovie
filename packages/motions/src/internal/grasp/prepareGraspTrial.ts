import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { GraspTrial } from "../body-kinematics/prepare-human-grasp-search/GraspTrial";
import type { IFitted } from "../body-kinematics/prepare-human-grasp-search/IFitted";
import type { IStrokeKey } from "../body-kinematics/prepare-human-grasp-search/IStrokeKey";
import { GRASP_TRIAL } from "./GRASP_TRIAL";
import type { IGraspDemand } from "./IGraspDemand";
import { graspDemandInputs } from "./graspDemandInputs";

/** Bind one candidate's independent hand measurements to its concrete keys. */
export function prepareGraspTrial(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  posture: IAutoMovieMotionHumanPosture,
  trial: GraspTrial,
): (demand: IGraspDemand, key: IStrokeKey, fit: IFitted) => void {
  const currentStance = guardStance(posture);
  return (demand, key, { miss, departure, judged }) => {
    if (
      currentStance === undefined ||
      key.reference !== false ||
      key.posture !== posture
    )
      return;
    const inputs = graspDemandInputs(demand);
    const score = { miss, departure, judged };
    const read: NonNullable<IGraspDemand[typeof GRASP_TRIAL]> = (
      current,
      arm,
    ) => {
      if (current !== body || arm !== side || demand.posture !== posture ||
          !currentStance() ||
          !graspDemandInputs(demand).every((value, index) => Object.is(value, inputs[index])))
        return undefined;
      return { ...key, trial: { read: trial, score } };
    };
    // A copied or rebuilt demand must stand on its own. Only the original
    // carries the trial, and no table holds on to it after this candidate.
    Object.defineProperty(demand, GRASP_TRIAL, {
      value: read,
      configurable: true,
    });
  };
}

/** Only an ordinary, data-only stance may hand a measured key to the search. */
function guardStance(
  posture: IAutoMovieMotionHumanPosture,
): (() => boolean) | undefined {
  const records = new Set<object>([posture]);
  const checks: (() => boolean)[] = [];
  for (const record of records) {
    const prototype = Object.getPrototypeOf(record);
    if (
      prototype !== Object.prototype &&
      prototype !== null &&
      prototype !== Array.prototype
    )
      return undefined;
    const names = Reflect.ownKeys(record);
    const values: unknown[] = [];
    for (const name of names) {
      const entry = Object.getOwnPropertyDescriptor(record, name);
      if (!entry || !("value" in
        entry) || typeof entry.value === "function")
        return undefined;
      values.push(entry.value);
      if (entry.value !== null && typeof entry.value === "object")
        records.add(entry.value);
    }
    checks.push(() => {
      if (
        Object.getPrototypeOf(record) !== prototype || Reflect.ownKeys(record).length !== names.length
      )
        return false;
      return names.every((name, index) => {
        const entry = Object.getOwnPropertyDescriptor(record, name);
        return entry !== undefined && "value" in entry && Object.is(entry.value, values[index]);
      });
    });
  }
  return () => checks.every((check) => check());
}

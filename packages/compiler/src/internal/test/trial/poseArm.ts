import type { IAutoMovieInstantReference, IAutoMovieStagingGoal } from "@automovie/interface";

import { goalOnValue } from "./goalOnValue";
import { TRIAL_SIDES } from "./TRIAL_SIDES";
import type { TrialSide } from "./TrialSide";

/** The wish for the bend of an elbow and the outward angle of its upper arm at one moment, degrees. */
export function poseArm(
  id: string,
  at: IAutoMovieInstantReference,
  body: string,
  side: TrialSide,
  pose: { readonly elbow: number; readonly outward: number },
): readonly IAutoMovieStagingGoal[] {
  const sign: number = TRIAL_SIDES.find((one) => one.side === side)?.sign ?? 1;
  return [
    goalOnValue({ id: `${id}Elbow`, at, body, of: `${side}Elbow`, axis: "bend", value: pose.elbow, spread: 10 }),
    goalOnValue({ id: `${id}Outward`, at, body, of: `${side}Shoulder`, axis: "y", value: -sign * pose.outward, spread: 10 }),
  ];
}

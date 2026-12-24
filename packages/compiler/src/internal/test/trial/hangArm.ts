import type { IAutoMovieInstantReference, IAutoMovieStagingGoal } from "@automovie/interface";

import { goalOnValue } from "./goalOnValue";
import { poseArm } from "./poseArm";
import type { TrialSide } from "./TrialSide";

/** The wish that an arm hangs at one moment. */
export function hangArm(id: string, at: IAutoMovieInstantReference, body: string, side: TrialSide): readonly IAutoMovieStagingGoal[] {
  const turn = (name: string, of: string, axis: string): IAutoMovieStagingGoal => goalOnValue({ id: `${id}${name}`, at, body, of: `${side}${of}`, axis, value: 0, spread: 5 });
  return [
    ...poseArm(id, at, body, side, { elbow: 10, outward: 5 }),
    turn("Forward", "Shoulder", "x"), turn("Twist", "Shoulder", "twist"), turn("Roll", "Elbow", "roll"),
  ];
}

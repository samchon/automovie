import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPrepareHumanKeyedSupportGoal as IGoal } from "./IPrepareHumanKeyedSupportGoal";

/** Balance the starting placement between one target for each hand. */
export function prepareHumanKeyedSupportGripCentre(goals: readonly IGoal[]): IAutoMovieVector3 | undefined {
  if (goals.length !== 2) return undefined;
  const first: IGoal = goals[0]!;
  const second: IGoal = goals[1]!;
  const a: IAutoMovieMotionHumanContactWindow["part"] =
    first.contact.window.part;
  const b: IAutoMovieMotionHumanContactWindow["part"] =
    second.contact.window.part;
  if (
    (a !== "leftHand" || b !== "rightHand") &&
    (a !== "rightHand" || b !== "leftHand")
  )
    return undefined;
  return AutoMovieEngineVector3.mean([
    first.frame.position,
    second.frame.position,
  ]);
}

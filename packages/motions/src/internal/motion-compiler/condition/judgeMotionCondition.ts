import type {
  IAutoMovieMotionCondition,
  IAutoMovieMotionConditionVerdict,
} from "@automovie/interface";

import type { MovementResult } from "../movement/MovementResult";
import type { IMotionConditionReads } from "./IMotionConditionReads";
import { judgeClear } from "./judgeClear";
import { judgeFacing } from "./judgeFacing";
import { judgeStanding } from "./judgeStanding";
import { judgeWith } from "./judgeWith";

/**
 * Judge a declared condition on the prepared film. It changes no movement.
 *
 * @param condition The condition.
 * @param reads The film's readers.
 * @param path The condition's declared path.
 * @returns Where it holds and where it breaks, or the findings that keep it
 *   from being judged.
 */
export function judgeMotionCondition(
  condition: IAutoMovieMotionCondition,
  reads: IMotionConditionReads,
  path: string,
): MovementResult<IAutoMovieMotionConditionVerdict> {
  switch (condition.type) {
    case "clear":
      return judgeClear(condition, reads, path);
    case "facing":
      return judgeFacing(condition, reads, path);
    case "standing":
      return judgeStanding(condition, reads, path);
    case "with":
      return judgeWith(condition, reads, path);
  }
}

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { CastRole } from "./CastRole";
import { isHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Another role's performer, refused on the role's axis when absent.
 */
export function reader(
  context: IAutoMovieMotionHumanActionContext,
  role: CastRole,
  subject: string,
): IAutoMovieResult<IAutoMovieMotionHumanPerformerReader, IAutoMovieMotionError, null> {
  try {
    return { success: true, value: context.performer(subject) };
  } catch (error) {
    if (!isHumanMotionAbort(error) || error.kind !== "participant") throw error;
    return refuseHumanMotion({
      kind: "participant",
      axis: `partners.${role}`,
      value: subject,
      feasible: error.feasible ?? null,
      reason: error.reason,
      fix: error.fix,
    }, context.offset);
  }
}

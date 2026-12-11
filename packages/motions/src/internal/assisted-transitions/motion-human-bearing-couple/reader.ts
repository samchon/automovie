import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
} from "@automovie/interface";

import type { CastRole } from "./CastRole";
import { createHumanMotionAbort, isHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/**
 * Another role's performer, refused on the role's axis when absent.
 */
export function reader(
  context: IAutoMovieMotionHumanActionContext,
  role: CastRole,
  subject: string,
): IAutoMovieMotionHumanPerformerReader {
  try {
    return context.performer(subject);
  } catch (error) {
    if (!(isHumanMotionAbort(error))) throw error;
    throw createHumanMotionAbort({
      kind: "participant",
      axis: `partners.${role}`,
      value: subject,
      feasible: error.feasible ?? null,
      reason: error.reason,
      fix: error.fix,
    });
  }
}

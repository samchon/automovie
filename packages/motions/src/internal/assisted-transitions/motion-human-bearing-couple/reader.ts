import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
} from "../../../law/AutoMovieMotionHumanRefusal";
import type { CastRole } from "./CastRole";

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
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: `partners.${role}`,
      value: subject,
      feasible: error.feasible ?? null,
      reason: error.reason,
      fix: error.fix,
    });
  }
}

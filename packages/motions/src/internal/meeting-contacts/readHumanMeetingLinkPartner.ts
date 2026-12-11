import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
} from "@automovie/interface";
import { createHumanMotionAbort, isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";


/** Resolve a named partner before planning the holds. */
export function readHumanMeetingLinkPartner(
  context: IAutoMovieMotionHumanActionContext,
  partner: string,
): IAutoMovieMotionHumanPerformerReader {
  try {
    return context.performer(partner);
  } catch (error: unknown) {
    if (!(error instanceof Error)) throw error;
    if (isHumanMotionAbort(error) && error.kind !== "participant")
      throw error;
    throw createHumanMotionAbort({
      kind: "participant",
      axis: "partner",
      value: partner,
      reason: error.message,
      fix: "place the named partner before preparing the link",
    });
  }
}

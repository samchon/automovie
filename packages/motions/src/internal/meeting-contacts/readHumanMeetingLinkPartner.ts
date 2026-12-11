import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieResult,
} from "@automovie/interface";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";


/** Resolve a named partner before planning the holds. */
export function readHumanMeetingLinkPartner(
  context: IAutoMovieMotionHumanActionContext,
  partner: string,
): IAutoMovieResult<IAutoMovieMotionHumanPerformerReader, IAutoMovieMotionError, null> {
  try {
    return { success: true, value: context.performer(partner) };
  } catch (error: unknown) {
    if (isHumanMotionAbort(error))
      return refuseHumanMotion(error, error.location?.filmTime, error.location?.point);
    if (!(error instanceof Error)) throw error;
    return refuseHumanMotion({
      kind: "participant",
      axis: "partner",
      value: partner,
      reason: error.message,
      fix: "place the named partner before preparing the link",
    });
  }
}

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieResult,
} from "@automovie/interface";
import { isHumanMissing } from "../human-performance-reading/refuseHumanMissing";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";

/** Resolve a named partner before planning the holds. */
export function readHumanMeetingLinkPartner(
  context: IAutoMovieMotionHumanActionContext,
  partner: string,
): IAutoMovieResult<IAutoMovieMotionHumanPerformerReader, IAutoMovieMotionError, null> {
  try {
    return { success: true, value: context.performer(partner) };
  } catch (error: unknown) {
    if (!isHumanMissing(error, "performer", partner)) throw error;
    const diagnostic = toHumanMotionError(error, error.location?.filmTime ?? context.offset, error.location?.point);
    return { success: false, value: null, errors: [{
      ...diagnostic,
      location: { subject: partner, ...diagnostic.location, ...error.location },
    }] };
  }
}

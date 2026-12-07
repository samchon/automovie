import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { missing as measureHumanHandVoiceMissing } from "./missing";

/** Read the instrument prop, or refuse a missing one. */
export function instrumentProp(context: IAutoMovieMotionHumanActionContext, subject: string): IAutoMovieMotionHumanPropReader {
  try {
    return context.prop(subject);
  } catch {
    return measureHumanHandVoiceMissing(
      subject,
      subject,
      "the score cannot find its instrument prop",
    );
  }
}

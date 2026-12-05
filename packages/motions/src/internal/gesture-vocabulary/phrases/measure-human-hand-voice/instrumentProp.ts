import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPropReader } from "@automovie/interface";

import { missing as measureHumanHandVoiceMissing } from "./missing";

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

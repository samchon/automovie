import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { prepareProbe } from "./prepareProbe";

export const rigidGap: Motion["audit"]["rigidGap"] = (reader, request) => {
  const row = prepareProbe(reader, request, false)?.(request.instant);
  return row
    ? { success: true, value: row.gap }
    : motionFailure(
        "motion.rigidGap",
        "reference",
        request.subject,
        "retained shapes and posed frames",
        "A segment or the probed prop is unavailable.",
      );
};

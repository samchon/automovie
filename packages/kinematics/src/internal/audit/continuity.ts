import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { auditTimes } from "./auditTimes";
import { prepareContinuity } from "./prepareContinuity";
import { worldJoints } from "./worldJoints";

export const continuity: Motion["continuity"] = (reader, subject, interval, rate) => {
  const times = auditTimes(reader, rate, interval);
  if (!times) return motionFailure("motion.continuity", "range", subject, "a covered positive-rate grid",
    "The requested interval or sampling rate is invalid.");
  const path = prepareContinuity(reader, subject, true);
  for (const filmSecond of times) {
    const sample = reader.read({ filmSecond });
    if (!sample.success) return sample;
    const row = sample.value.performers.find((p) => p.id === subject);
    if (!row || !path.observe(filmSecond, worldJoints(row)))
      return motionFailure("motion.continuity", "reference", subject, "the same retained joints at each instant",
        "An observation is missing or its joint set changed at " + filmSecond + ".");
  }
  return { success: true, value: [...path.findings.values()] };
};

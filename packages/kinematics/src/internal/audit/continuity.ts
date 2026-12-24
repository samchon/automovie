import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { auditTimes } from "./auditTimes";
import { prepareContinuity } from "./prepareContinuity";
import { worldJoints } from "./worldJoints";

export const continuity: Motion["audit"]["continuity"] = (
  reader,
  subject,
  interval,
  rate,
) => {
  const times = auditTimes(reader, rate, interval);
  if (!times) return motionFailure("motion.continuity", "range", subject, "a covered positive-rate grid",
    "The requested interval or sampling rate is invalid.");
  const path = prepareContinuity(reader, subject, true);
  for (let i = 0; i < times.length; ++i) {
    const filmSecond = times[i]!;
    const sample = reader.read({ filmSecond });
    if (!sample.success) return sample;
    const performers = sample.value.performers;
    let row: (typeof performers)[number] | undefined;
    for (let j = 0; j < performers.length; ++j) {
      if (performers[j]!.id === subject) {
        row = performers[j]!;
        break;
      }
    }
    const observed = row && path.observe(filmSecond, worldJoints(row));
    if (path.failure) return path.failure;
    if (!observed)
      return motionFailure("motion.continuity", "reference", subject, "the same retained joints at each instant",
        "An observation is missing or its joint set changed at " + filmSecond + ".");
  }
  return { success: true, value: [...path.findings.values()] };
};

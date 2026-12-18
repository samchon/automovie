import type {
  IAutoMovieMotionHumanCue,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import { toHumanMotionError } from "../../../human-refusal-diagnostics/toHumanMotionError";
import type { ICueTrackOutcome } from "./ICueTrackOutcome";

/**
 * Place one cue per section, at its own second or where a wave of constant
 * speed reaches its distance. Sections never run backward.
 */
export function placeSectionWaveCues(
  wave: IAutoMovieMotionHumanCue.ISectionWave,
): ICueTrackOutcome {
  // The type gives each form the other's fields as `never`, so `times` marks
  // the form in seconds.
  const metres: boolean = wave.times === undefined;
  let values: readonly number[];
  let origin: number = 0;
  let rate: number = 1;
  if (wave.times !== undefined) values = wave.times;
  else {
    if (!(wave.start >= 0))
      return refuseHumanMotion({
        kind: "parameter", axis: "start", value: wave.start,
        reason: "a section wave needs a nonnegative origin second",
        fix: "start the wave at or after the film origin",
      });
    if (!(wave.speed > 0))
      return refuseHumanMotion({
        kind: "parameter", axis: "speed", value: wave.speed,
        reason: "a section wave needs a positive speed",
        fix: "give a speed above zero metres per second",
      });
    values = wave.distances;
    origin = wave.start;
    rate = wave.speed;
  }
  const field: string = metres ? "distances" : "times";
  if (values.length === 0)
    return refuseHumanMotion({
      kind: "parameter", axis: field, value: values,
      reason: "a section wave needs at least one section",
      fix: "supply at least one section",
    });
  const track: IAutoMovieScheduleCue[] = [];
  let previous: number = 0;
  let previousTime: number = origin;
  for (const [index, value] of values.entries()) {
    if (!(value >= 0))
      return refused(index, value, `section ${index} needs a nonnegative value`, "use a nonnegative starting value");
    if (value < previous)
      return refused(index, value, `section ${index} is out of order`, "order the sections from first to last");
    const time: number = metres ? origin + value / rate : value;
    if (value > previous && time <= previousTime)
      return refused(index, value, `section ${index} needs an advancing film second`, "use sections that advance at distinguishable film seconds", time);
    track.push({ name: "section", time });
    previous = value;
    previousTime = time;
  }
  return { success: true, value: track };

  function refused(
    index: number,
    value: number,
    reason: string,
    fix: string,
    time?: number,
  ): ICueTrackOutcome {
    return {
      success: false,
      value: track.length === 0 ? null : track,
      errors: [
        toHumanMotionError(
          { kind: "parameter", axis: `${field}[${index}]`, value, reason, fix },
          time,
        ),
      ],
    };
  }
}

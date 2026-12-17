import type {
  IAutoMovieMotionHumanCue,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { toHumanMotionError } from "../../../human-refusal-diagnostics/toHumanMotionError";
import type { ICueTrackOutcome } from "./ICueTrackOutcome";
import { orderCues } from "./orderCues";

/**
 * Place each line's ends, accents and phrase ends, in film order across the
 * lines. A cue outside its line refuses the line and everything after it.
 */
export function placeDialogueCues(
  lines: readonly IAutoMovieMotionHumanCue.ILine[],
): ICueTrackOutcome {
  const track: IAutoMovieScheduleCue[] = [];
  for (const [index, line] of lines.entries()) {
    if (!(line.start <= line.end))
      return refused(
        `lines[${index}].end`,
        line.end,
        `line ${index} ends before it starts`,
        "place the end at or after the line's start",
      );
    const cues: IAutoMovieScheduleCue[] = [
      { name: "lineStart", time: line.start },
    ];
    for (const field of ["accents", "phrases"] as const)
      for (const [at, time] of (line[field] ?? []).entries()) {
        if (!(time >= line.start && time <= line.end))
          return refused(
            `lines[${index}].${field}[${at}]`,
            time,
            `line ${index} has ${field === "accents" ? "an accent" : "a phrase end"} at ${time} s, outside its ${line.start} to ${line.end} s`,
            "put the cue within its line's interval",
          );
        cues.push({ name: field === "accents" ? "accent" : "phraseEnd", time });
      }
    track.push(...cues, { name: "lineEnd", time: line.end });
  }
  return { success: true, value: orderCues(track) };

  function refused(
    axis: string,
    value: number,
    reason: string,
    fix: string,
  ): ICueTrackOutcome {
    return {
      success: false,
      value: track.length === 0 ? null : orderCues(track),
      errors: [
        toHumanMotionError({ kind: "parameter", axis, value, reason, fix }, value),
      ],
    };
  }
}

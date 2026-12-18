import type {
  IAutoMovieMotionHumanCue,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { toHumanMotionError } from "../../../human-refusal-diagnostics/toHumanMotionError";
import type { ICueTrackOutcome } from "./ICueTrackOutcome";
import { orderCues } from "./orderCues";

/**
 * Place each line's ends, accents and phrase ends, in film order across the
 * lines. A line with an id also places the same instants under its own
 * names, `${id}/lineStart`, `${id}/accent`, `${id}/phraseEnd` and
 * `${id}/lineEnd`, each right after its scene-wide twin, and each of its
 * marks as `${id}/mark/${name}`. A cue or mark outside its line, a repeated
 * line id, an id with `/` or a repeated mark name refuses the line and
 * everything after it.
 */
export function placeDialogueCues(
  lines: readonly IAutoMovieMotionHumanCue.ILine[],
): ICueTrackOutcome {
  const track: IAutoMovieScheduleCue[] = [];
  const ids: Set<string> = new Set();
  for (const [index, line] of lines.entries()) {
    if (!(line.start <= line.end))
      return refused(
        `lines[${index}].end`,
        line.end,
        `line ${index} ends before it starts`,
        "place the end at or after the line's start",
      );
    const { id }: IAutoMovieMotionHumanCue.ILine = line;
    if (id !== undefined) {
      if (id.length === 0 || id.includes("/"))
        return refused(
          `lines[${index}].id`,
          id,
          `line ${index}'s id "${id}" is empty or holds "/", which separates a line's own instant names`,
          "give the line the dialogue line's id, without \"/\"",
        );
      if (ids.has(id))
        return refused(
          `lines[${index}].id`,
          id,
          `line ${index} repeats the id "${id}" of an earlier line`,
          "give each line its own dialogue line id",
        );
      ids.add(id);
    }
    const cues: IAutoMovieScheduleCue[] = [];
    const place = (name: string, time: number): void => {
      cues.push({ name, time });
      if (id !== undefined) cues.push({ name: `${id}/${name}`, time });
    };
    place("lineStart", line.start);
    for (const field of ["accents", "phrases"] as const)
      for (const [at, time] of (line[field] ?? []).entries()) {
        if (!(time >= line.start && time <= line.end))
          return refused(
            `lines[${index}].${field}[${at}]`,
            time,
            `line ${index} has ${field === "accents" ? "an accent" : "a phrase end"} at ${time} s, outside its ${line.start} to ${line.end} s`,
            "put the cue within its line's interval",
          );
        place(field === "accents" ? "accent" : "phraseEnd", time);
      }
    const names: Set<string> = new Set();
    for (const [at, mark] of (line.marks ?? []).entries()) {
      if (id === undefined)
        return refused(
          `lines[${index}].marks[${at}]`,
          mark.name,
          `line ${index} has a mark but no id to name it by`,
          "give the line the dialogue line's id",
        );
      if (names.has(mark.name))
        return refused(
          `lines[${index}].marks[${at}].name`,
          mark.name,
          `line ${index} repeats the mark "${mark.name}"`,
          "give each mark of a line its own name",
        );
      names.add(mark.name);
      if (!(mark.time >= line.start && mark.time <= line.end))
        return refused(
          `lines[${index}].marks[${at}].time`,
          mark.time,
          `line ${index} has the mark "${mark.name}" at ${mark.time} s, outside its ${line.start} to ${line.end} s`,
          "put the mark within its line's interval",
        );
      cues.push({ name: `${id}/mark/${mark.name}`, time: mark.time });
    }
    place("lineEnd", line.end);
    track.push(...cues);
  }
  return { success: true, value: orderCues(track) };

  function refused(
    axis: string,
    value: number | string,
    reason: string,
    fix: string,
  ): ICueTrackOutcome {
    return {
      success: false,
      value: track.length === 0 ? null : orderCues(track),
      errors: [
        toHumanMotionError(
          { kind: "parameter", axis, value, reason, fix },
          typeof value === "number" ? value : undefined,
        ),
      ],
    };
  }
}

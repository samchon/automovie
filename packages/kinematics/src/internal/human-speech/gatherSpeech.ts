import type { IAutoMovieCompilerRegistry as Registry } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFinding } from "../motion/motionFinding";
import type { ISpokenLine } from "./ISpokenLine";
import { admitSpeech } from "./admitSpeech";
import { speechSeconds } from "./speechSeconds";
import { spokenBy } from "./spokenBy";

/**
 * Every line of a performance in time order, those of its own tracks beside
 * those its actions speak, with a finding for each one a single voice cannot
 * speak.
 *
 * @param tracks The placed lines of the performance's own tracks.
 * @param actions The placed actions.
 * @param cut Whether an action is cut by its own declaration.
 * @param errors Receives the findings.
 */
export function gatherSpeech(
  tracks: readonly ISpokenLine[],
  actions: readonly IHumanAction[],
  cut: (row: IHumanAction["row"]) => boolean,
  errors: Registry.IRelative<string>[],
): readonly ISpokenLine[] {
  const lines: ISpokenLine[] = [...tracks];
  for (const action of actions) {
    const { row, parts } = action;
    for (const [index, part] of parts.entries()) {
      if (part.type !== "speak") continue;
      const { start, speech } = part.props;
      const path: readonly (string | number)[] =
        [
          "performers",
          row.performer,
          "actions",
          row.action,
          "parts",
          index,
          "props",
        ];
      const second: number | undefined = row.instants.find(
        ({ name }) => name === start,
      )?.filmSecond;
      if (second === undefined)
        errors.push(motionFinding("motion.speech", "reference", [...path, "start"], start,
          "an instant of the enclosing action", `Action ${row.action} of ${row.performer} names no instant "${start}".`,
          "Start the line on an instant of its action."));
      // Less than half a frame of the line's own clock loses no part of it.
      else if (
        second + speechSeconds(speech) - 0.5 / speech.fps > row.interval.end &&
        !cut(row)
      )
        errors.push(motionFinding("motion.speech", "timing", [...path, "speech"], second + speechSeconds(speech),
          `a line that ends by ${row.interval.end} film seconds`,
          `Action ${row.action} of ${row.performer} ends before its line "${speech.line}".`,
          "Lengthen the action, or speak the line on the performance's own speech track."));
    }
    lines.push(...spokenBy(action));
  }
  lines.sort((a, b) => a.start - b.start);
  const last: Map<string, ISpokenLine> = new Map();
  const named: Map<string, Set<string>> = new Map();
  for (const spoken of lines) {
    const { performer, speech, start, path } = spoken;
    const malformed: Registry.IRelative<string> | null = admitSpeech(
      speech,
      path,
    );
    if (malformed) errors.push(malformed);
    const own: Set<string> = named.get(performer) ?? new Set();
    if (own.has(speech.line))
      errors.push(motionFinding("motion.speech", "duplicate", [...path, "line"], speech.line,
        "a line named once by its performer", `${performer} speaks two lines named "${speech.line}".`,
        "Rename one line."));
    named.set(performer, own.add(speech.line));
    const before: ISpokenLine | undefined = last.get(performer);
    if (before && start < before.end)
      errors.push(motionFinding("motion.speech", "conflict", path, start, `a start from ${before.end} film seconds on`,
        `${performer} begins "${speech.line}" while still speaking "${before.speech.line}".`,
        "Start the line when the one before it has ended."));
    if (!before || spoken.end > before.end) last.set(performer, spoken);
  }
  return lines;
}

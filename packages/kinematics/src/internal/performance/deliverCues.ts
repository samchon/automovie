import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFinding } from "../motion/motionFinding";

/** Append performed signals without renumbering any authored beat. */
export function deliverCues(
  authored: readonly Reader.ICue[],
  actions: readonly IHumanAction[],
  receivers: readonly string[],
  errors: Registry.IRelative<string>[],
): readonly Reader.ICue[] {
  const sent: Omit<Reader.ICue, "index">[] = [];
  let receiverSet: ReadonlySet<string> | undefined;
  for (const { row, cues } of actions) for (
    const { entity, name, time } of
    cues ??
    []
  ) {
    const filmSecond = row.entry + time;
    if (filmSecond < row.interval.start || filmSecond >= row.interval.end)
      continue;
    receiverSet ??= new Set(receivers);
    if (!receiverSet.has(entity)) {
      errors.push(
        motionFinding(
          "motion.cues",
          "reference",
          [...row.occurrence.path, "cue", name],
          entity,
          "a placed receiving performer",
          "The cue has no recipient.",
          "Name a performer in this performance.",
        ),
      );
      continue;
    }
    sent.push({ track: entity, event: name, filmSecond });
  }
  if (!sent.length) return authored;
  const next = new Map<string, number>();
  for (const { track, event, index } of authored) {
    const key = `${track}\0${event}`;
    next.set(key, Math.max(next.get(key) ?? 0, index + 1));
  }
  const result = [...authored];
  for (const row of sent.sort((a, b) => a.filmSecond - b.filmSecond)) {
    const key = `${row.track}\0${row.event}`;
    const index = next.get(key) ?? 0;
    result.push({ ...row, index });
    next.set(key, index + 1);
  }
  return result;
}

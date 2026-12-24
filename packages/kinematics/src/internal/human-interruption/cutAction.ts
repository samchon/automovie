import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionOccurrence,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { spokenBy } from "../human-speech/spokenBy";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { IPerformanceTiming } from "../performance/IPerformanceTiming";
import { resolveInstant } from "../performance/resolveInstant";
import type { IInterruptionRows } from "./IInterruptionRows";
import { admitInterruption } from "./admitInterruption";

export function cutAction(
  context: Context,
  call: IPerformanceCall,
  rows: Reader.IAction[],
  prior: Pick<IPerformanceTiming, "actions" | "cues" | "interactions" | "speech">,
  start: number,
  end: number,
  placed: ReadonlyMap<IAutoMovieMotionOccurrence, Pick<IInterruptionRows, "policy"> & Pick<IHumanAction, "row" | "parts">>,
  successor: IPerformanceCall | undefined,
): IAutoMovieResult<true, Registry.IRelative<string>, null> {
  const { until, interruptedBy } = call.action;
  let selected: Reader.IAction | undefined;
  let cut: number = end;
  if (until?.type === "share") {
    if (!(until.ratio >= 0 && until.ratio <= 1))
      return motionFailure("motion.schedule", "range", until.ratio, "a share in [0, 1]",
        "The requested share is outside the action.", ["until", "ratio"]);
    if (until.ratio !== 1) cut = start + (end - start) * until.ratio;
  } else if (until) {
    if (until.type === "proximity")
      return motionFailure("motion.schedule", "service", call.action.id, "a witnessed proximity crossing",
        "The placement has no geometric crossing time.", ["until"]);
    const self: boolean = until.type === "instant" && until.performer === call.performer &&
      until.anchor === call.action.id;
    const time: number | null = self
      ? resolveInstant({ ...prior, actions: rows }, until, (row) => {
          selected = row;
        })
      : resolveInstant(
          until.type === "speech"
            ? {
                ...prior,
                speech: [
                  ...[...placed.values()].flatMap(spokenBy),
                  ...prior.speech ?? [],
                ],
              }
            : prior,
          until,
        );
    if (time === null)
      return motionFailure("motion.schedule", "reference", until.type === "instant" ? until.name : until.type,
        "one resolved occurrence and instant", "The cut cue is missing or ambiguous.", ["until"]);
    cut = time;
  }
  if (!(cut >= start && cut <= end))
    return motionFailure("motion.schedule", "timing", cut, `a cut in [${start}, ${end}] film seconds`,
      "The cut lies outside the action.", ["until"]);

  // At a shared boundary an explicit occurrence can select either side.
  // A share or an external cue ends the occurrence that reaches it first.
  function covers(row: Reader.IAction): boolean {
    return row.interval.start <= cut && cut <= row.interval.end;
  }
  const source: Reader.IAction | undefined = selected && covers(selected)
    ? selected
    : rows.find((row) => covers(row) && placed.has(row.occurrence));
  if (interruptedBy) {
    const human = source && placed.get(source.occurrence);
    if (!source || !human) return motionFailure("motion.interruption", "reference", call.action.id,
      "a human composition at the cut", "The source has no active cut policy.", ["interruptedBy"]);
    const result: ReturnType<typeof admitInterruption> = admitInterruption(
      context,
      call,
      { source, policy: human.policy, cut },
      successor,
    );
    if (!result.success) return result;
  }
  let count: number = 0;
  for (const row of rows) {
    if (row.interval.start > cut || (row.interval.start === cut && source && source !== row &&
        placed.has(row.occurrence))) continue;
    const events: Reader.IAction["events"] = row.events.filter(
      (event) => event.filmSecond < cut,
    );
    rows[count++] = row.interval.end <= cut ? { ...row, events } : {
      ...row, interval: { ...row.interval, end: cut }, events,
      decisive: row.decisive !== null && row.decisive <= cut ? row.decisive : null,
      instants: [...row.instants.filter((a) => a.name !== "end" && a.filmSecond <= cut),
        { name: "end", filmSecond: cut }],
    };
  }
  rows.length = count;
  if (!count || rows[count - 1]!.interval.end !== cut)
    return motionFailure("motion.schedule", "timing", cut, "a cut on a placed interval",
      "No played occurrence covers this cut.", ["until"]);
  return { success: true, value: true };
}

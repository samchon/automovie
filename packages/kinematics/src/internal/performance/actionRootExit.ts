import type {
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { barExit } from "../human-bar/barExit";
import { crawlExit } from "../human-floor/crawlExit";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceCall } from "./IPerformanceCall";
import { standingExit } from "./standingExit";

/** Resolve the completed terminal root placement of a prior root-moving human action. */
export function actionRootExit(
  item: IHumanAction,
  call: IPerformanceCall,
  errors?: Registry.IRelative<string>[],
): Frame | undefined {
  const { row, step, travel, travelOffset = 0 } = item;
  if (item.tumble) return row.instants.find((a) => a.name === "end")?.filmSecond === row.interval.end
    ? item.tumble.exit : undefined;
  if (item.parts[0]?.type === "crawl" || item.parts[0]?.type === "crawlDown") return crawlExit(item);
  const ownerCall: IPerformanceCall = row.performer === call.performer ? call : {
    ...call,
    bar: () => call.performerBar?.(row.performer),
    entry: () => call.performerEntry?.(row.performer),
  };
  if (item.standingEntry && (row.exitBase === "standing" || row.exitBase === "leaning"))
    return standingExit(item, ownerCall);
  if (item.barEntry && row.exitBase === "hanging") {
    const entry = ownerCall.bar?.();
    if (!entry) return undefined;
    const exit = barExit(item, entry.rig, item.barEntry, entry.joints, (id, site) =>
      call.facts?.stations.find((s) => s.id === id && s.site === site)?.frame);
    if (exit.success) return exit.value;
    if (errors) for (const error of exit.errors)
      errors.push(motionFailure(error.producer, error.kind, row.action,
        error.expected, error.reason, error.segments).errors[0]!);
    return undefined;
  }
  if (item.climb) return row.entry + item.climb.arrival <= row.interval.end
    ? item.climb.exit : undefined;
  if (item.aerial) return row.instants.find((a) => a.name === "end")?.filmSecond === row.interval.end
    ? item.aerial.exit : undefined;
  if (step) {
    const landing = row.instants.find((a) => a.name === step.times.trailContact);
    return landing && landing.filmSecond <= row.interval.end ? step.exit : undefined;
  }
  return travel && !travel.refusal && row.entry + (travelOffset + travel.seconds) <= row.interval.end
    ? travel.exit : undefined;
}

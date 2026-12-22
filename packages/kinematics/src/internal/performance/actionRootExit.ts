import type {
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { barExit } from "../human-bar/barExit";
import { bearingExit } from "../human-bearing/bearingExit";
import { crawlExit } from "../floor-descent/crawlExit";
import { forceExit } from "../human-force/forceExit";
import { swingExit } from "../human-swing/swingExit";
import { readTravelRoot } from "../human-travel/readTravelRoot";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceCall } from "./IPerformanceCall";
import { standingExit } from "./standingExit";

/**
 * Resolve the completed terminal root placement of a prior root-moving human action.
 *
 * @param place The root of another performer when the action ends. Without it, where others set a body down stays open.
 */
export function actionRootExit(
  item: IHumanAction,
  call: IPerformanceCall,
  errors?: Registry.IRelative<string>[],
  place?: (performer: string) => Frame | undefined,
): Frame | undefined {
  const { row, step, travel, travelOffset = 0 } = item;
  const borne: Frame | undefined = place && bearingExit(item, call, place);
  if (borne) return borne;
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
  const swung = swingExit(item);
  if (swung) return swung.root;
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
  if (item.ladder) return row.instants.find((a) => a.name === item.ladder!.endName)?.filmSecond === row.interval.end
    ? item.ladder.exit : undefined;
  if (item.aerial) return row.instants.find((a) => a.name === "end")?.filmSecond === row.interval.end
    ? item.aerial.exit : undefined;
  if (step) {
    // Until the second foot lands, the body stands across the obstacle.
    const landing = row.instants.find((a) => a.name === step.times.trailContact);
    if (!landing || landing.filmSecond > row.interval.end) return undefined;
  }
  const pushed: Frame | undefined = forceExit(item);
  if (pushed) return pushed;
  return travel && !travel.refusal ? readTravelRoot(travel, row.interval.end - (row.entry + travelOffset)) : undefined;
}

import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { barExit } from "../human-bar/barExit";
import { bearingExit } from "../human-bearing/bearingExit";
import { crawlExit } from "../floor-descent/crawlExit";
import { runningDistance } from "../human-travel/runningDistance";
import { travelBearingWait } from "../human-travel/travelBearingWait";
import type { ITravelClock } from "../human-travel/ITravelClock";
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
  if (item.ladder) return row.instants.find((a) => a.name === item.ladder!.endName)?.filmSecond === row.interval.end
    ? item.ladder.exit : undefined;
  if (item.aerial) return row.instants.find((a) => a.name === "end")?.filmSecond === row.interval.end
    ? item.aerial.exit : undefined;
  if (step) {
    const landing = row.instants.find((a) => a.name === step.times.trailContact);
    return landing && landing.filmSecond <= row.interval.end ? step.exit : undefined;
  }
  if (!travel || travel.refusal) return undefined;
  const cut = row.interval.end - (row.entry + travelOffset);
  if (cut >= travel.seconds) return travel.exit;
  if (cut <= 0) return travel.entry;
  return travelFrameAt(travel, cut);
}

/** Resolve the analytical horizontal root placement of a cut travel clock at local time `cut`. */
function travelFrameAt(clock: ITravelClock, cut: number): Frame {
  const spans = clock.spans ?? [clock];
  let elapsed = 0;
  let span = spans[spans.length - 1]!;
  for (const candidate of spans) {
    if (cut <= elapsed + candidate.seconds || candidate === span) {
      span = candidate;
      break;
    }
    elapsed += candidate.seconds;
  }
  const local = Math.max(0, Math.min(span.seconds, cut - elapsed));
  const steps = span.footfalls;
  if (!steps.length) return span.entry;
  const last = steps.length - 1;
  let i = Math.min(last, Math.floor(local / span.period));
  if (i > 0 && local < steps[i - 1]!.time) --i;
  else if (i < last && local >= steps[i]!.time) ++i;
  if (span.duty) {
    const dx = span.exit.position.x - span.entry.position.x;
    const dz = span.exit.position.z - span.entry.position.z;
    const total = span.advance * last;
    const forward = total > 0 ? { x: dx / total, y: 0, z: dz / total } : { x: 0, y: 0, z: 0 };
    const distance = runningDistance(span, span.duty, i, local);
    const baseY = i === 0 ? span.entry.position.y : span.exit.position.y;
    return {
      position: V.addScaled({ x: span.entry.position.x, y: baseY, z: span.entry.position.z }, forward, distance),
      rotation: Q.copy(span.entry.rotation),
    };
  }
  const step = steps[i]!;
  const stancePos = i === 0 ? span.entry.position : steps[i - 1]!.point;
  const fromPos = i < 2 ? span.entry.position : steps[i - 2]!.point;
  const u = local <= step.leave ? 0 : local >= step.time ? 1 : (local - step.leave) / (step.time - step.leave);
  const wait = travelBearingWait(span.lift);
  const weight = Unit.smoothstep(Math.min(1, Math.max(0, (u - wait) / (1 - 2 * wait))));
  if (span.turn) return {
    position: V.copy(span.entry.position),
    rotation: Q.prepareSlerp(span.entry.rotation, span.exit.rotation)((i + weight) / 2),
  };
  const moving = u === 1 ? step.point : V.addScaled(fromPos, V.subtract(step.point, fromPos), weight);
  return {
    position: V.addScaled(stancePos, V.subtract(moving, stancePos), 0.5),
    rotation: Q.copy(span.entry.rotation),
  };
}

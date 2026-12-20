import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { MotionEnvelope } from "./MotionEnvelope";
import { prepareEntityTracks } from "./prepareEntityTracks";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { preparePropSites } from "./preparePropSites";
import { prepareRootTracks } from "./prepareRootTracks";
import { prepareSubject } from "./prepareSubject";
import { retainedMotion } from "./retainedMotion";

export function bindPerformance(
  request: IAutoMovieCompilerRequest,
  snapshot: IPerformanceSnapshot,
  demand: Reader.IRequest,
): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, null> {
  const { timing, environment, selection } = snapshot;
  const interval: Reader["interval"] = demand.interval ?? timing.interval;
  if (!(interval.start >= timing.interval.start && interval.end <= timing.interval.end && interval.end >= interval.start))
    return motionFailure("motion.window", "range", null,
      "an interval covered by the performance", "The requested interval is outside playback.");
  let placements: readonly IAutoMovieEnvironment.IPlacement[] = [];
  if (environment) {
    const compiled: ReturnType<IAutoMovieCompilerEnvironment["compile"]> = request.environment.compile({
      target: "environment", id: environment.id, scope: environment.type === "reference" ? environment.scope
        : [...(selection.scope ?? []), { type: "performance", id: selection.id }],
    });
    if (!compiled.success) return compiled;
    placements = compiled.value.placements;
  }
  const performers: Reader.ISubject[] = [];
  const shapes: IAutoMovieEnvironmentCollisionShape[] = [];
  const used: Set<string> = new Set();
  for (const row of snapshot.performers) {
    if (row.source.type === "placement") {
      const identity: string = JSON.stringify([row.source.path, row.source.iterations]);
      if (used.has(identity)) return motionFailure("motion.entry", "duplicate", row.id,
        "one controller per placement", "Two performers control the same placed instance.");
      used.add(identity);
    }
    const prepared: ReturnType<typeof prepareSubject> = prepareSubject(request, snapshot, row, demand, placements);
    if (!prepared.success) return prepared;
    performers.push(prepared.value.subject);
    shapes.push(...prepared.value.shapes);
  }
  const simulations: Reader.ISimulation[] = [];
  for (const [i, window] of snapshot.simulations.entries()) {
    const duration: number = window.end - window.start;
    if (window.kind === "kinematic") {
      if (!(window.start >= 0 && duration > 0 && window.end <= timing.interval.end))
        return motionFailure("motion.simulate", "timing", i, "a covered kinematic interval",
          "The kinematic interval is outside the performance.", ["simulations", i]);
      simulations.push({ window, duration });
      continue;
    }
    if (!(window.start >= 0 && duration > 0 && window.end <= timing.interval.end && window.step > 0 &&
        Number.isSafeInteger(duration / window.step)))
      return motionFailure("motion.simulate", "timing", i, "a window covered by whole declared steps",
        "The step does not cover the requested simulation interval.", ["simulations", i]);
    if (Object.keys(window.subjects).some((id) => !timing.performers.includes(id)))
      return motionFailure("motion.simulate", "reference", i, "declared participants",
        "A simulation subject is missing.", ["simulations", i]);
    if (window.released?.length || Object.values(window.subjects).some((subject) => subject.releaseOnContact) ||
        snapshot.forces.length)
      return motionFailure("motion.simulate", "service", i, "a resolved physical world",
        "The released or forced tracks need an admitted physical solve.", ["simulations", i]);
    simulations.push({ window, duration });
  }
  const ids: Set<string> = new Set(performers.map((row) => row.id));
  const plans: ReturnType<typeof prepareRootTracks>[] = [];
  for (const row of performers) {
    const tracks = prepareEntityTracks(request, row, timing);
    if (!tracks.success) return tracks;
    plans.push(prepareRootTracks(row, shapes, timing.tracks, timing.interval, tracks.value));
  }
  const byId = new Map(performers.map(({ id }, index) => [id, index]));
  const order = demand.performers?.map((id) => byId.get(id)!);
  const props = preparePropSites(request, snapshot);
  if (!props.success) return props;
  const reader: Reader = preparePerformanceReader({
    actions: timing.actions.filter((row) => ids.has(row.performer)),
    events: timing.events.filter((event) => ids.has(event.performer)),
    cues: timing.cues, interactions: timing.interactions,
    custody: [], contacts: [], simulations,
  }, interval, (instant) => {
    const rows = plans.map((plan) => plan.sample(instant));
    return { success: true, value: {
      filmSecond: instant.filmSecond, performers: order
        ? order.map((index) => structuredClone(rows[index]!.subject))
        : structuredClone(rows.map((row) => row.subject)),
      shapes: structuredClone(rows.flatMap((row) => row.shapes)),
      flights: [], inHand: [], effects: [],
    } };
  }, undefined, props.value);
  if (!snapshot.forces.length && !snapshot.props.length)
    Object.defineProperty(reader, retainedMotion, { value: new MotionEnvelope(plans, selection) });
  return { success: true, value: reader };
}
